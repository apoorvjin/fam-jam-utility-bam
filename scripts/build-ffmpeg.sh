#!/usr/bin/env bash
# Builds the small video engine that ships inside the app: FFmpeg (https://ffmpeg.org) with only the
# parts Video Create needs. LGPL v2.1+ (no --enable-gpl), run as a separate program.
# H.264 is written by the system's own encoder: VideoToolbox on macOS, Media Foundation on Windows.
#
# Usage: scripts/build-ffmpeg.sh <rust target, e.g. aarch64-apple-darwin> [extra configure options]
# Result: src-tauri/binaries/ffmpeg-<target>  (picked up by src-tauri/engine.conf.json)
set -euo pipefail
TARGET="${1:?Give the Rust target, e.g. aarch64-apple-darwin}"; shift || true
VERSION=8.1.2
SHA256=464beb5e7bf0c311e68b45ae2f04e9cc2af88851abb4082231742a74d97b524c
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${FFMPEG_WORK:-$ROOT/target/ffmpeg}"
EXE=""; case "$TARGET" in *windows*) EXE=.exe;; esac
OUT="$ROOT/src-tauri/binaries/ffmpeg-$TARGET$EXE"
mkdir -p "$WORK" "$ROOT/src-tauri/binaries"

TAR="$WORK/ffmpeg-$VERSION.tar.xz"
sum() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
if [ ! -f "$TAR" ] || [ "$(sum "$TAR")" != "$SHA256" ]; then
  # Ubuntu keeps an identical copy of the release, in case ffmpeg.org can't be reached.
  for url in "https://ffmpeg.org/releases/ffmpeg-$VERSION.tar.xz" "http://archive.ubuntu.com/ubuntu/pool/universe/f/ffmpeg/ffmpeg_$VERSION.orig.tar.xz"; do
    curl -fsSL --retry 3 -m 300 -o "$TAR" "$url" && [ "$(sum "$TAR")" = "$SHA256" ] && break
    rm -f "$TAR"
  done
  [ -f "$TAR" ] || { echo "Could not download FFmpeg $VERSION (or its checksum is wrong)" >&2; exit 1; }
fi

BUILD="$WORK/$TARGET"
rm -rf "$BUILD"; mkdir -p "$BUILD"
tar xJf "$TAR" -C "$BUILD" --strip-components=1
cd "$BUILD"

PLATFORM=()
case "$TARGET" in
  *apple-darwin)
    ARCH="${TARGET%%-*}"; CLANG_ARCH="$ARCH"; MIN=11.0
    if [ "$ARCH" = aarch64 ]; then CLANG_ARCH=arm64; else MIN=10.15; fi
    PLATFORM+=(--enable-videotoolbox --enable-encoder=h264_videotoolbox
      --enable-hwaccel=h264_videotoolbox,hevc_videotoolbox,prores_videotoolbox,vp9_videotoolbox
      --arch="$ARCH" --target-os=darwin --cc="clang -arch $CLANG_ARCH"
      --extra-cflags="-mmacosx-version-min=$MIN" --extra-ldflags="-mmacosx-version-min=$MIN")
    [ "$(uname -m)" = "$CLANG_ARCH" ] || PLATFORM+=(--enable-cross-compile)
    ;;
  *windows*) PLATFORM+=(--enable-w32threads --enable-d3d11va --enable-mediafoundation --enable-encoder=h264_mf --extra-ldflags=-static) ;;
esac
case "$TARGET" in *windows*) ;; *) PLATFORM+=(--enable-pthreads) ;; esac

list() { tr -s ' \n' ',,' <<<"$*" | sed 's/,$//'; }
./configure --disable-everything --disable-autodetect --disable-doc --disable-debug --disable-network \
  --disable-ffprobe --disable-ffplay \
  --enable-protocol=file,pipe \
  --enable-demuxer="$(list mov matroska avi mpegts mpegps asf flv dv mp3 aac ac3 flac ogg wav aiff amr caf rawvideo pcm_f32le)" \
  --enable-decoder="$(list h264 hevc mpeg4 mpeg2video mpeg1video mjpeg vp8 vp9 prores h263 msmpeg4v3 wmv2 wmv3 vc1 dvvideo rawvideo \
      aac aac_latm mp3float mp2float ac3 eac3 alac flac vorbis opus amrnb amrwb wmav2 \
      pcm_s16le pcm_s16be pcm_s24le pcm_s24be pcm_s32le pcm_f32le pcm_u8 pcm_mulaw pcm_alaw adpcm_ima_qt adpcm_ima_wav adpcm_ms)" \
  --enable-parser="$(list h264 hevc mpeg4video mpegvideo mjpeg vp8 vp9 h263 vc1 aac aac_latm mpegaudio ac3 flac vorbis opus)" \
  --enable-encoder="$(list mjpeg aac rawvideo pcm_s16le pcm_f32le wrapped_avframe)" \
  --enable-muxer="$(list mp4 image2 rawvideo pcm_f32le wav null)" \
  --enable-filter="$(list scale crop fps format transpose hflip vflip rotate setpts trim setsar lut3d yadif null copy select aresample atempo aformat anull atrim asetpts)" \
  --enable-bsf="$(list h264_mp4toannexb hevc_mp4toannexb aac_adtstoasc extract_extradata vp9_superframe_split)" \
  --enable-swscale --enable-swresample \
  ${PLATFORM[@]+"${PLATFORM[@]}"} "$@"
JOBS="$(nproc 2>/dev/null || sysctl -n hw.ncpu)"
make -j"$JOBS" "ffmpeg$EXE" >"$WORK/$TARGET.log" 2>&1 || { tail -60 "$WORK/$TARGET.log" >&2; exit 1; }
cp "ffmpeg$EXE" "$OUT"
case "$TARGET" in
  *apple-darwin) strip "$OUT"; codesign --force --sign - "$OUT" ;;
  *) strip "$OUT" ;;
esac
cp COPYING.LGPLv2.1 "$ROOT/src-tauri/binaries/FFmpeg-LICENSE.txt"
ls -l "$OUT"
