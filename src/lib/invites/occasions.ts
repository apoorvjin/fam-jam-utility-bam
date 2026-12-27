// Occasions, the designs that suit them, and ready-made wording. "{name}" is filled in with who the card is for.
import type { CardKind } from "./model";
import { w, type Occasion, type Wording } from "./occasionKit";
import { MORE } from "./occasionsMore";
export { GROUPS, type GroupId, type Occasion, type Wording } from "./occasionKit";

const FIRST: Occasion[] = [
  {
    id: "birthday", group: "birthdays", label: "Birthday", emoji: "🎂", who: "Whose birthday", whoExample: "Riya",
    designs: ["balloons", "confetti", "cake", "number", "gatsby", "disco", "bold", "bloom", "music", "butterflies", "snapshot", "sunshine", "terrazzo"],
    match: /birthday|b'?day|जन्मदिन/i,
    invite: [
      w("You're invited to", "{name}'s Birthday Party", "Come for cake, games and good company."),
      w("Let's celebrate", "{name} is turning a year older!", "Good food, great people and a very big cake. All we need is you."),
      w("Save your appetite", "Cake with {name}", "It wouldn't be the same without you."),
      w("आप सादर आमंत्रित हैं", "{name} का जन्मदिन", "आपकी उपस्थिति से हमारी खुशी दोगुनी हो जाएगी।", "hi"),
    ],
    wish: [
      w("Wishing you a very", "Happy Birthday {name}!", "May the year ahead bring you good health, plenty of laughter and everything you're hoping for."),
      w("Hip hip hooray", "It's your day, {name}!", "Eat the cake, make the wish and enjoy every minute of it."),
      w("To someone special", "Happy Birthday", "Thank you for being you. We are so lucky to have you in our lives."),
      w("जन्मदिन की", "हार्दिक शुभकामनाएँ {name}", "आपका आने वाला साल खुशियों, सेहत और सफलता से भरा हो।", "hi"),
    ],
  },
  {
    id: "kids", group: "birthdays", label: "Kids' party", emoji: "🎈", who: "Whose party", whoExample: "Aarav",
    designs: ["dino", "space", "unicorn", "hero", "mermaid", "princess", "football", "cricket", "racing", "jungle", "rainbow", "sea", "pirates", "candy", "gaming", "digger", "pets", "circus", "art", "movie", "basketball", "pilot", "farm", "butterflies", "teddy", "balloons", "cake", "confetti"],
    invite: [
      w("3, 2, 1… party!", "{name}'s Birthday Party", "Games, goodies and lots of cake. Bring your dancing shoes!"),
      w("Come and play", "{name} is having a party!", "There will be games, treats and a surprise or two."),
      w("Hooray!", "Join {name}'s birthday fun", "Parents are welcome to stay for tea."),
    ],
    wish: [
      w("Hip hip hooray!", "Happy Birthday {name}!", "Hope your day is full of cake, presents and giggles."),
      w("Look who's growing up", "Happy Birthday {name}!", "May all your wishes come true, even the silly ones."),
    ],
  },
  {
    id: "wedding", group: "weddings", label: "Wedding", emoji: "💍", who: "The couple", whoExample: "Ananya & Rohan",
    designs: ["shaadi", "elephants", "peacock", "roses", "watercolour", "eucalyptus", "lineart", "boho", "rustic", "geometric", "marble", "monogram", "vintage", "beach", "backwaters", "marigold", "gatsby", "classic", "snapshot"],
    match: /wedding(?!\s+anniversary)|shaadi|vivah/i,
    invite: [
      w("Together with their families", "{name}", "request the pleasure of your company at their wedding"),
      w("With joyful hearts we invite you to the wedding of", "{name}", "Your presence and blessings would mean the world to us."),
      w("Save the date", "{name} are getting married", "Formal invitation to follow."),
      w("॥ श्री गणेशाय नमः ॥", "{name}", "के शुभ विवाह के अवसर पर आप सपरिवार सादर आमंत्रित हैं।", "hi"),
    ],
    wish: [
      w("Congratulations", "{name}", "Wishing you a lifetime of love, laughter and happiness together."),
      w("To the happy couple", "Best wishes {name}", "May every day be as full of joy as today."),
      w("नवविवाहित जोड़े को", "हार्दिक शुभकामनाएँ", "आपका दांपत्य जीवन प्रेम और खुशियों से भरा रहे।", "hi"),
    ],
  },
  {
    id: "sangeet", group: "weddings", label: "Mehndi & sangeet", emoji: "💃", who: "The couple", whoExample: "Ananya & Rohan",
    designs: ["garba", "marigold", "shaadi", "peacock", "disco", "neon", "rangoli", "bloom", "fireworks"],
    match: /sangeet|mehndi|haldi/i,
    invite: [
      w("Join us for the", "Mehndi & Sangeet", "An evening of music, dance and colour with {name}."),
      w("Get your dancing shoes on", "Sangeet Night", "Celebrate with {name} before the big day."),
      w("Sunshine and turmeric", "Haldi Ceremony", "Wear yellow and join us in blessing {name}."),
    ],
  },
  {
    id: "engagement", group: "weddings", label: "Engagement", emoji: "🥂", who: "The couple", whoExample: "Meera & Kabir",
    designs: ["cheers", "geometric", "starry", "roses", "watercolour", "gatsby", "eucalyptus", "hearts", "monogram", "snapshot"],
    match: /engagement|sagai/i,
    invite: [
      w("They said yes!", "{name}'s Engagement", "Join us to raise a glass to the happy couple."),
      w("Please join us to celebrate the engagement of", "{name}", "Dinner and dancing to follow."),
      w("सगाई समारोह", "{name}", "इस शुभ अवसर पर आपका आशीर्वाद हमारे लिए अमूल्य है।", "hi"),
    ],
    wish: [w("Congratulations", "{name} are engaged!", "So happy for you both. Here's to the beginning of forever.")],
  },
  {
    id: "anniversary", group: "weddings", label: "Anniversary", emoji: "❤️", who: "The couple", whoExample: "Mom & Dad",
    designs: ["roses", "cheers", "vintage", "starry", "hearts", "gatsby", "marble", "eucalyptus", "snapshot", "fireworks"],
    match: /anniversary|सालगिरह/i,
    invite: [
      w("Celebrate with us", "{name}'s Anniversary", "Join us for an evening of memories, good food and laughter."),
      w("Still in love after all these years", "{name}", "Please join us as we celebrate their wedding anniversary."),
    ],
    wish: [
      w("Happy Anniversary", "{name}", "Here's to the years behind you and the many more to come."),
      w("To a wonderful couple", "Happy Anniversary", "May your love keep growing, year after year."),
      w("शादी की सालगिरह", "मुबारक हो {name}", "आप दोनों का साथ हमेशा यूँ ही बना रहे।", "hi"),
    ],
  },
  {
    id: "baby", group: "family", label: "Baby shower", emoji: "🍼", who: "The parent-to-be", whoExample: "Neha",
    designs: ["moon", "elephants", "gingham", "rainbow", "teddy", "watercolour", "stripes", "eucalyptus", "bloom", "lotus"],
    match: /baby shower|godh ?bharai/i,
    invite: [
      w("Oh baby!", "Baby Shower for {name}", "Help us shower the mum-to-be with love, advice and tiny socks."),
      w("A little one is on the way", "{name}'s Baby Shower", "Join us for games, cake and cuddly wishes."),
      w("Join us for the", "Godh Bharai of {name}", "Please come and bless the mother and the little one."),
    ],
    wish: [
      w("Hello, little one", "Congratulations!", "Wishing you sleepy smiles, tiny cuddles and a house full of joy."),
      w("Welcome to the world", "Baby {name}", "So happy for your growing family."),
    ],
  },
  {
    id: "naming", group: "family", label: "Naming ceremony", emoji: "👶", who: "The baby or family", whoExample: "Vihaan",
    designs: ["lotus", "kalash", "marigold", "moon", "rainbow", "teddy", "dove", "krishna"],
    match: /naming|namkaran|christening|baptism|annaprashan/i,
    invite: [
      w("With blessings and joy", "Naming Ceremony", "Join us as our little one, {name}, receives a name and your blessings."),
      w("Please join us for the", "Annaprashan of {name}", "Come and share the first taste of rice, and lunch for everyone."),
      w("नामकरण संस्कार", "नन्हे मेहमान का नामकरण", "आपके आशीर्वाद के बिना यह अवसर अधूरा है।", "hi"),
    ],
  },
  {
    id: "housewarming", group: "family", label: "Housewarming", emoji: "🏡", who: "", designs: ["home", "kalash", "rustic", "marigold", "lotus", "gardenlights", "eucalyptus", "picnic"],
    match: /house ?warming|griha ?pravesh/i,
    invite: [
      w("New address, same us", "Housewarming Party", "Come and see the new place. We'll provide the food if you bring the stories."),
      w("We've moved!", "Our Door Is Open", "Join us for snacks, a tour and good company."),
      w("With the blessings of our elders", "Griha Pravesh", "Please join us for the puja, followed by lunch."),
      w("गृह प्रवेश", "हमारे नए घर में आपका स्वागत है", "पूजा एवं भोजन में सपरिवार पधारें।", "hi"),
    ],
    wish: [w("Congratulations on your", "New Home", "May it be filled with laughter, good food and happy memories.")],
  },
  {
    id: "puja", group: "faith", label: "Puja & prayers", emoji: "🪔", who: "", designs: ["om", "kalash", "marigold", "lotus", "diyas", "trishul", "kolam", "shaadi", "classic"],
    match: /puja|pooja|katha|havan|jagran/i,
    invite: [
      w("You are warmly invited to", "Satyanarayan Puja", "Join us for prayers and prasad with family and friends."),
      w("With devotion we invite you to", "Ganesh Puja", "Aarti will be followed by prasad and lunch."),
      w("सादर आमंत्रण", "श्री सत्यनारायण कथा", "कथा एवं प्रसाद ग्रहण करने हेतु सपरिवार पधारें।", "hi"),
    ],
  },
  {
    id: "dinner", group: "parties", label: "Dinner & party", emoji: "🍽️", who: "", designs: ["gatsby", "gardenlights", "cocktail", "cheers", "blocks", "classic", "confetti", "eucalyptus", "winter"],
    match: /dinner|party/i,
    invite: [
      w("Please join us for", "Dinner at Ours", "Good food, good friends and nowhere to rush off to."),
      w("Dress up a little", "Cocktails & Conversation", "An evening of drinks, small plates and old stories."),
      w("Because we miss you", "Saturday Supper", "Come hungry. Leave happy."),
    ],
  },
  {
    id: "picnic", group: "parties", label: "BBQ & potluck", emoji: "🧺", who: "", designs: ["grill", "picnic", "sunshine", "gingham", "bloom", "autumn"],
    match: /picnic|bbq|barbecue|potluck/i,
    invite: [
      w("Fire up the grill", "Backyard BBQ", "Bring a dish to share and your best sunhat."),
      w("Everyone brings something", "Family Potluck", "Tell us what you're bringing so we don't end up with nine desserts."),
      w("Pack a blanket", "Picnic in the Park", "Sandwiches, games and an afternoon in the sun."),
    ],
  },
  {
    id: "reunion", group: "family", label: "Family get-together", emoji: "👨‍👩‍👧‍👦", who: "", designs: ["snapshot", "rustic", "picnic", "postcard", "confetti", "bloom", "classic", "sunshine"],
    match: /reunion|get.?together/i,
    invite: [
      w("It's been too long", "Family Get-together", "Three generations, one table and far too much food. Please come."),
      w("All the cousins, one place", "Family Reunion", "Bring old photos and new stories."),
    ],
  },
  {
    id: "graduation", group: "work", label: "Graduation", emoji: "🎓", who: "The graduate", whoExample: "Kavya",
    designs: ["grad", "trophy", "confetti", "bold", "gatsby", "snapshot"],
    match: /graduation|convocation/i,
    invite: [
      w("The hat is off to", "{name}'s Graduation Party", "Join us to celebrate years of hard work and one very proud family."),
      w("Caps off to a job well done", "{name} graduates!", "Come and celebrate with us."),
    ],
    wish: [
      w("Congratulations", "You did it, {name}!", "All that hard work paid off. We can't wait to see what you do next."),
      w("So proud of you", "Happy Graduation {name}", "The tassel was worth the hassle."),
    ],
  },
  {
    id: "farewell", group: "work", label: "Farewell & retirement", emoji: "✈️", who: "Who is leaving", whoExample: "Mr Sharma",
    designs: ["postcard", "confetti", "cheers", "sunshine", "vintage", "classic", "snapshot"],
    match: /farewell|retire/i,
    invite: [
      w("Before they go", "Farewell to {name}", "Join us to say thank you, good luck and see you soon."),
      w("After years of early mornings", "{name} is retiring!", "Help us celebrate a wonderful career."),
    ],
    wish: [
      w("Farewell and good luck", "We'll miss you, {name}", "Thank you for everything. The next chapter is lucky to have you."),
      w("Happy Retirement", "{name}", "May your days be long, your tea be hot and your alarm clock be silent."),
    ],
  },
  // --------------------------------------------------------------- festivals
  {
    id: "diwali", group: "festivals", label: "Diwali", emoji: "🪔", who: "", designs: ["diyas", "rangoli", "fireworks", "marigold"],
    match: /diwali|deepavali|दिवाली|दीपावली/i,
    invite: [
      w("Join us for an evening of lights", "Diwali Party", "Diyas, sweets, cards and good company."),
      w("दीपों का त्योहार", "दीपावली मिलन", "आइए, मिलकर रोशनी और खुशियाँ बाँटें।", "hi"),
    ],
    wish: [
      w("Wishing you and your family a", "Happy Diwali", "May the festival of lights fill your home with warmth, good health and happiness."),
      w("Light, love and laddoos", "Shubh Deepavali", "May every lamp you light bring you joy in the year ahead."),
      w("आपको और आपके परिवार को", "शुभ दीपावली", "दीपों का यह पर्व आपके जीवन में सुख, शांति और समृद्धि लाए।", "hi"),
    ],
  },
  {
    id: "holi", group: "festivals", label: "Holi", emoji: "🌈", who: "", designs: ["holi", "rangoli", "bloom"],
    match: /holi\b|होली/i,
    invite: [w("Wear white, leave in colour", "Holi Party", "Gulal, gujiya and thandai for everyone."), w("रंगों का त्योहार", "होली मिलन समारोह", "रंग, गुझिया और ठंडाई के साथ आपका इंतज़ार रहेगा।", "hi")],
    wish: [w("Have a bright and colourful", "Happy Holi", "May your life be as full of colour as today."), w("रंगों से भरी", "होली की शुभकामनाएँ", "आपके जीवन में खुशियों के सारे रंग बिखरें।", "hi")],
  },
  {
    id: "rakhi", group: "festivals", label: "Raksha Bandhan", emoji: "🧿", who: "Brother or sister", whoExample: "Aarav",
    designs: ["rakhi", "marigold", "rangoli"], match: /raksha|rakhi/i,
    wish: [w("To the best partner in crime", "Happy Raksha Bandhan {name}", "Through every fight over the remote, you've always been on my side."), w("रक्षाबंधन की", "हार्दिक शुभकामनाएँ {name}", "भाई-बहन का यह प्यार हमेशा बना रहे।", "hi")],
  },
  {
    id: "ganesh", group: "festivals", label: "Ganesh Chaturthi", emoji: "🌺", who: "", designs: ["om", "marigold", "lotus", "kalash", "rangoli"], match: /ganesh|vinayak/i,
    invite: [w("Bappa is coming home", "Ganesh Chaturthi", "Join us for darshan, aarti and modak."), w("गणपति बाप्पा मोरया", "श्री गणेश स्थापना", "दर्शन एवं आरती हेतु सपरिवार पधारें।", "hi")],
    wish: [w("Ganpati Bappa Morya", "Happy Ganesh Chaturthi", "May Bappa clear every obstacle and bless your home with joy."), w("गणपति बाप्पा मोरया", "गणेश चतुर्थी की शुभकामनाएँ", "विघ्नहर्ता आपके सभी कष्ट दूर करें।", "hi")],
  },
  {
    id: "navratri", group: "festivals", label: "Navratri", emoji: "🔱", who: "", designs: ["garba", "trishul", "rangoli", "marigold", "shaadi", "lotus"], match: /navratri|durga|dussehra|vijaya|garba/i,
    invite: [w("Bring your dandiya", "Garba Night", "An evening of music, twirls and good food."), w("Join us for", "Durga Puja", "Pushpanjali, bhog and family time.")],
    wish: [w("Nine nights of joy", "Happy Navratri", "May the goddess bless you with strength, health and happiness."), w("Victory of good over evil", "Happy Dussehra", "May truth and goodness light your way.")],
  },
  {
    id: "sankranti", group: "festivals", label: "Makar Sankranti", emoji: "🪁", who: "", designs: ["kites", "pongal", "marigold", "sunshine"], match: /sankranti|pongal|lohri|uttarayan/i,
    invite: [w("Kai po che!", "Kite Party on the Terrace", "Bring your sharpest manjha. We'll bring the tilgul.")],
    wish: [w("Til gul ghya, god god bola", "Happy Makar Sankranti", "May your hopes fly as high as the kites."), w("Around the bonfire", "Happy Lohri", "Warmth, rewri and good wishes to you and yours."), w("Pongalo Pongal!", "Happy Pongal", "May your home overflow with plenty.")],
  },
  {
    id: "eid", group: "festivals", label: "Eid", emoji: "🌙", who: "", designs: ["crescent", "starry", "moonrise", "gatsby", "classic"], match: /\beid\b|ramadan|ramzan/i,
    invite: [w("Join us for", "Eid Lunch", "Biryani, sheer khurma and family."), w("You're warmly invited to", "Iftar at Our Home", "Let's break our fast together.")],
    wish: [w("Wishing you and your family", "Eid Mubarak", "May this Eid bring peace to your home and joy to your heart."), w("A blessed month to you", "Ramadan Kareem", "May your prayers be answered and your table be full.")],
  },
  {
    id: "christmas", group: "festivals", label: "Christmas", emoji: "🎄", who: "", designs: ["wreath", "snowman", "jumper", "xmasnight", "winter", "snapshot"], match: /christmas|xmas/i,
    invite: [w("Eat, drink and be merry", "Christmas Party", "Mince pies, carols and terrible jumpers."), w("You're on the nice list", "Christmas Lunch", "Join us at our table this Christmas.")],
    wish: [w("Wishing you a", "Merry Christmas", "May your days be cosy, your heart be light and your plate be full."), w("Peace, love and joy", "Season's Greetings", "Warmest wishes to you and your family this Christmas and always."), w("From our family to yours", "Merry Christmas and a Happy New Year", "")],
  },
  {
    id: "newyear", group: "festivals", label: "New Year", emoji: "🎆", who: "", designs: ["fireworks", "gatsby", "disco", "cheers", "neon", "confetti", "winter"], match: /new year/i,
    invite: [w("Let's count down together", "New Year's Eve Party", "Music, snacks and a midnight toast."), w("Out with the old", "Ring in the New Year", "Come as you are. Stay past midnight.")],
    wish: [w("Cheers to a", "Happy New Year", "Wishing you health, happiness and a fresh start full of good things."), w("नव वर्ष की", "हार्दिक शुभकामनाएँ", "नया साल आपके लिए नई खुशियाँ और नई उम्मीदें लाए।", "hi")],
  },
  {
    id: "valentine", group: "weddings", label: "Valentine's", emoji: "💘", who: "Your valentine", whoExample: "my love", designs: ["hearts", "roses", "starry", "neon", "kraft", "snapshot", "bloom"], match: /valentine/i,
    invite: [w("Just the two of us", "Dinner, {name}?", "Candles are lit. Bring your appetite.")],
    wish: [w("Happy Valentine's Day", "To {name}", "Every day with you is my favourite day."), w("Roses are red", "You're my favourite", "Thank you for all the little things.")],
  },
  {
    id: "mothers", group: "kind", label: "Mother's Day", emoji: "🌷", who: "What you call her", whoExample: "Mom", designs: ["bloom", "tulips", "lineart", "roses", "watercolour", "gingham", "snapshot", "sunshine", "eucalyptus"], match: /mother'?s day|mothering/i,
    wish: [w("Happy Mother's Day", "Thank you, {name}", "For every packed lunch, every late night and every hug. We love you."), w("To the heart of our home", "Happy Mother's Day", "You make everything better just by being there."), w("मातृ दिवस की शुभकामनाएँ", "प्यारी माँ", "आपके प्यार और त्याग के लिए धन्यवाद।", "hi")],
  },
  {
    id: "fathers", group: "kind", label: "Father's Day", emoji: "👔", who: "What you call him", whoExample: "Dad", designs: ["classic", "trophy", "vintage", "grill", "snapshot", "sunshine", "picnic"], match: /father'?s day/i,
    wish: [w("Happy Father's Day", "Thank you, {name}", "For the lifts, the advice and the bad jokes. We wouldn't change a thing."), w("To our hero", "Happy Father's Day", "You taught us everything that matters.")],
  },
  {
    id: "easter", group: "festivals", label: "Easter", emoji: "🐣", who: "", designs: ["eggs", "tulips", "gingham", "bloom", "rainbow"], match: /easter/i,
    invite: [w("Hop on over", "Easter Egg Hunt", "Bring a basket. Lunch after the last egg is found.")],
    wish: [w("Wishing you a", "Happy Easter", "May your day be bright, your basket be full and your heart be light.")],
  },
  {
    id: "halloween", group: "festivals", label: "Halloween", emoji: "🎃", who: "", designs: ["ghosts", "halloween"], match: /halloween/i,
    invite: [w("Enter if you dare", "Halloween Party", "Costumes, candy and a few harmless frights."), w("Creep it real", "Trick or Treat at Ours", "Prizes for the best costume.")],
    wish: [w("Have a spooky", "Happy Halloween", "More treats than tricks to you and yours.")],
  },
  {
    id: "thanksgiving", group: "festivals", label: "Thanksgiving", emoji: "🍂", who: "", designs: ["autumn", "rustic", "classic", "picnic"], match: /thanksgiving/i,
    invite: [w("Gather with us for", "Thanksgiving Dinner", "Come hungry, leave with leftovers.")],
    wish: [w("Wishing you a", "Happy Thanksgiving", "Grateful for you, today and every day.")],
  },
  {
    id: "hanukkah", group: "festivals", label: "Hanukkah", emoji: "🕎", who: "", designs: ["menorah", "winter"], match: /hanukkah|chanukah/i,
    invite: [w("Join us to light the candles", "Hanukkah Party", "Latkes, dreidels and family.")],
    wish: [w("Eight nights of light", "Happy Hanukkah", "May your home be filled with warmth, light and latkes.")],
  },
  {
    id: "lunar", group: "festivals", label: "Lunar New Year", emoji: "🏮", who: "", designs: ["lanterns", "fireworks"], match: /lunar new year|chinese new year/i,
    invite: [w("Join us for", "Lunar New Year Dinner", "Dumplings, red envelopes and good fortune.")],
    wish: [w("Wishing you good fortune", "Happy Lunar New Year", "May the new year bring you health, luck and happiness.")],
  },
  {
    id: "national", group: "festivals", label: "National days", emoji: "🎏", who: "", designs: ["tricolour", "fireworks", "kites"], match: /independence day|republic day|national day/i,
    invite: [w("Join us for the flag hoisting", "Independence Day", "Followed by sweets and songs.")],
    wish: [w("Celebrating freedom", "Happy Independence Day", "Let us remember those who gave us our tomorrow."), w("Proud today and always", "Happy Republic Day", "May our nation keep growing in peace and unity."), w("स्वतंत्रता दिवस की", "हार्दिक शुभकामनाएँ", "जय हिन्द!", "hi")],
  },
  // --------------------------------------------------------------- everyday
  {
    id: "thanks", group: "kind", label: "Thank you", emoji: "🙏", who: "Who you're thanking", whoExample: "Aunty Sunita", designs: ["bloom", "kraft", "tulips", "sunshine", "watercolour", "lineart", "eucalyptus", "classic", "snapshot"],
    wish: [w("From the bottom of our hearts", "Thank You {name}", "Your kindness made all the difference."), w("For coming, and for the gift", "Thank You!", "It meant so much to have you there."), w("दिल से", "धन्यवाद", "आपके स्नेह और साथ के लिए हम आभारी हैं।", "hi")],
  },
  {
    id: "congrats", group: "kind", label: "Congratulations", emoji: "🏆", who: "Who you're congratulating", whoExample: "Kavya", designs: ["trophy", "confetti", "fireworks", "balloons", "bold", "cheers", "sunshine"],
    wish: [w("You did it!", "Congratulations {name}", "We always knew you could. Enjoy every bit of it."), w("Well deserved", "So Proud of You", "Here's to you and everything that comes next."), w("बहुत-बहुत", "बधाई हो {name}", "आपकी यह सफलता हम सबके लिए गर्व की बात है।", "hi")],
  },
  {
    id: "getwell", group: "kind", label: "Get well", emoji: "🌻", who: "Who it's for", whoExample: "Grandpa", designs: ["sunshine", "pets", "tulips", "bloom", "teddy", "rainbow"],
    wish: [w("Sending you a big hug", "Get Well Soon {name}", "Rest up. We're thinking of you and hope you feel better every day.")],
  },
  {
    id: "sympathy", group: "kind", label: "Sympathy", emoji: "🕊️", who: "In memory of", whoExample: "Shri R. K. Rao", designs: ["candlelight", "classic", "eucalyptus", "lotus", "dove", "bodhi"],
    invite: [w("In loving memory of", "{name}", "Please join us for a prayer meeting to remember a life well lived.")],
    wish: [w("With deepest sympathy", "Thinking of You", "We are so sorry for your loss. Holding you and your family in our hearts.")],
  },
  {
    id: "other", group: "any", label: "Something else", emoji: "✨", who: "", designs: ["classic", "blocks", "watercolour", "terrazzo", "confetti", "bloom", "snapshot", "sunshine", "eucalyptus", "lineart", "kraft"],
    invite: [w("You're invited", "Save the Date", "We'd love to have you with us."), w("Please join us", "A Special Celebration", "More details to follow.")],
    wish: [w("Just because", "Thinking of You", "Sending you a smile and a big hug."), w("A little note to say", "Hello!", "Hope this brightens your day.")],
  },
];

// Kept in the order they are shown: by group, with the everyday ones first in each.
export const OCCASIONS: Occasion[] = [...FIRST, ...MORE];

const BY_ID = new Map(OCCASIONS.map((o) => [o.id, o]));
export const occasionById = (id: string): Occasion => BY_ID.get(id) ?? BY_ID.get("other")!;
export const occasionsFor = (kind: CardKind) => OCCASIONS.filter((o) => o[kind]?.length);
export function wordings(occasion: string, kind: CardKind): Wording[] {
  const o = occasionById(occasion);
  return o[kind]?.length ? o[kind]! : BY_ID.get("other")![kind]!;
}

const PLAIN = /^(?:happy|party|night|with|your|from|celebration|ceremony|festival|puja|the|and|for|jayanti|jubilee)$/i;
/** Some occasions cover two festivals: "Dussehra" should not open "Happy Durga Puja". */
export function wordingFor(occasion: string, kind: CardKind, title: string): number {
  const words = title.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((x) => x.length > 2 && !PLAIN.test(x));
  let best = 0; let most = 0;
  wordings(occasion, kind).forEach((x, n) => {
    const t = `${x.kicker} ${x.headline}`.toLowerCase();
    const hits = words.filter((v) => t.includes(v)).length;
    if (hits > most) { most = hits; best = n; }
  });
  return best;
}

/** Which occasion a calendar entry is about, and whose, or null. */
export function occasionOf(e: { title: string; kind?: string }): { occasion: string; who: string } | null {
  const t = e.title.trim();
  let occasion = e.kind === "birthday" ? "birthday" : e.kind === "anniversary" ? "anniversary" : "";
  // "New Year's Eve party" is New Year, not a dinner; "party" alone is the last resort.
  // The more particular ones come first: "Riya's first birthday" before "birthday".
  // A person called Mahavir or Vishu still has a birthday, not a festival.
  for (const [plain, particular] of [["birthday", "first"], ["anniversary", "jubilee"]]) if (!occasion && occasionById(plain).match!.test(t)) occasion = occasionById(particular).match!.test(t) ? particular : plain;
  if (!occasion) occasion = [...MORE, ...FIRST].find((o) => o.id !== "dinner" && o.match?.test(t))?.id ?? (OCCASIONS.find((o) => o.id === "dinner")!.match!.test(t) ? "dinner" : "");
  if (!occasion) return null;
  let who = "";
  if (occasionById(occasion).who) {
    const m = /^(.{1,40}?)['’]s?\s+(?:\d+(?:st|nd|rd|th)\s+)?(?:wedding\s+)?(?:birthday|b'?day|anniversary|graduation|wedding|engagement|baby shower|farewell|sangeet)/i.exec(t);
    who = m?.[1].trim() ?? "";
  }
  return { occasion, who };
}
