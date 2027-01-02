# Other people's work inside the app

The app uses many open-source libraries; their licences are in `Cargo.lock` and `package-lock.json` packages. Three parts ask to be named here.

**FFmpeg** (video and sound). The Mac and Windows installers include a small build of [FFmpeg](https://ffmpeg.org) 8.1.2 as a separate program, under the GNU Lesser General Public License, version 2.1 or later. The licence text ships with the app as `FFmpeg-LICENSE.txt`. The source is the unchanged release from ffmpeg.org, and [`scripts/build-ffmpeg.sh`](../scripts/build-ffmpeg.sh) is exactly how it is built. You can replace the `ffmpeg` program inside the app with your own build. H.264 video is written by the computer's own encoder (VideoToolbox on a Mac, Media Foundation on Windows). On Linux the app uses the FFmpeg from your system.

**Face finding** uses the [rustface](https://crates.io/crates/rustface) library and its bundled model, under the BSD 2-Clause and BSD 3-Clause licences.

**Lettering** on cards and titles uses fonts under the SIL Open Font License.
