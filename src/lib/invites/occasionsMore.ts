// More occasions, grouped like the ones in occasions.ts.
import { w, type Occasion } from "./occasionKit";

const couple = { who: "The couple", whoExample: "Ananya & Rohan" };

export const MORE: Occasion[] = [
  // ------------------------------------------------------------- birthdays and children
  {
    id: "first", group: "birthdays", label: "First birthday", emoji: "1️⃣", who: "The birthday baby", whoExample: "Anika",
    designs: ["number", "unicorn", "pilot", "jungle", "farm", "teddy", "rainbow", "gingham", "moon", "elephants"],
    match: /(?:first|1st) birthday|पहला जन्मदिन/i,
    invite: [
      w("Our little one is", "{name} turns 1!", "One year of giggles, first steps and sleepless nights. Come and celebrate with us."),
      w("Wild about one", "{name}'s First Birthday", "Join us for cake, cuddles and a very small birthday star."),
      w("आप सादर आमंत्रित हैं", "{name} का पहला जन्मदिन", "हमारे नन्हे मेहमान को अपना आशीर्वाद देने ज़रूर आएँ।", "hi"),
    ],
    wish: [
      w("One year old today", "Happy 1st Birthday {name}!", "May your life be as sweet as your smile."),
      w("To the proud parents", "{name} is 1!", "A year of love, laughter and very little sleep. You did it!"),
    ],
  },
  {
    id: "milestone", group: "birthdays", label: "Milestone birthday", emoji: "🎖️", who: "Whose birthday", whoExample: "Papa",
    designs: ["number", "gatsby", "bold", "marble", "disco", "vintage", "cocktail", "snapshot"],
    invite: [
      w("Cheers to the years", "{name} turns 50!", "Half a century calls for a very big party. Join us."),
      w("Finally official", "{name} turns 18!", "Come and celebrate a brand new grown-up."),
      w("Finally legal", "{name} turns 21!", "Music, food and a night to remember."),
      w("Hello, thirties", "{name} turns 30!", "Older, wiser and still first on the dance floor."),
      w("Life begins now", "{name} turns 40!", "Good friends, good food and not a word about the candles."),
      w("Sixty and splendid", "{name} turns 60!", "Join us for an evening of stories, blessings and thanks."),
      w("A life well loved", "{name} turns 75!", "Please join the whole family in celebrating a wonderful life."),
      w("आप सादर आमंत्रित हैं", "{name} के 60 वर्ष", "षष्टिपूर्ति के इस शुभ अवसर पर आपका स्नेह और उपस्थिति प्रार्थनीय है।", "hi"),
    ],
    wish: [
      w("Fifty and fabulous", "Happy 50th {name}!", "Here's to everything you've done, and everything still to come."),
      w("Welcome to grown-up life", "Happy 18th {name}!", "Big dreams, big adventures and a lot of love from all of us."),
      w("A golden age", "Happy 60th {name}!", "Thank you for the love, the lessons and the laughter."),
      w("Thirty looks good on you", "Happy 30th {name}!", "Your best decade starts today."),
    ],
  },
  {
    id: "twins", group: "birthdays", label: "Twins' or joint birthday", emoji: "👯", who: "Their names", whoExample: "Tara & Veer",
    designs: ["candy", "monogram", "balloons", "circus", "unicorn", "dino", "butterflies"],
    match: /twins|joint birthday/i,
    invite: [
      w("Double the fun", "{name} are having a party!", "Two birthdays, two cakes and twice the noise."),
      w("Two much fun", "{name}'s Birthday Party", "Come and celebrate our dynamic duo."),
    ],
    wish: [w("Twice as nice", "Happy Birthday {name}!", "Two wonderful people, one very special day.")],
  },
  {
    id: "sleepover", group: "birthdays", label: "Sleepover", emoji: "🛌", who: "Whose sleepover", whoExample: "Myra",
    designs: ["moon", "starry", "camping", "movie", "unicorn", "gaming"],
    match: /sleep ?over|pyjama|pajama/i,
    invite: [
      w("Pillows at the ready", "{name}'s Sleepover", "Bring pyjamas, a toothbrush and your best ghost story. Pancakes in the morning."),
      w("Up all night", "Pyjama Party at {name}'s", "Movies, midnight snacks and not much sleep."),
    ],
  },
  {
    id: "costume", group: "birthdays", label: "Costume party", emoji: "🦸", who: "Whose party", whoExample: "Kabir",
    designs: ["hero", "princess", "pirates", "circus", "mermaid", "butterflies"],
    match: /costume|fancy dress/i,
    invite: [
      w("Capes and crowns welcome", "{name}'s Costume Party", "Come as your favourite hero, princess, pirate or anything you like."),
      w("Calling all heroes", "{name} needs you!", "Put on your cape and save the day. Cake is the reward."),
    ],
  },
  {
    id: "playdate", group: "birthdays", label: "Play date & craft", emoji: "🎨", who: "Who is hosting", whoExample: "Zoya",
    designs: ["art", "pets", "farm", "sea", "digger", "sunshine"],
    match: /play ?date|craft party|art party/i,
    invite: [
      w("Come and get messy", "Art Party with {name}", "Paint, glue and glitter provided. Please wear old clothes."),
      w("Out to play", "Play Date at {name}'s", "Toys, snacks and a cup of tea for the grown-ups."),
    ],
  },
  // ------------------------------------------------------------- weddings and love
  {
    id: "savedate", group: "weddings", label: "Save the date", emoji: "📅", ...couple,
    designs: ["lineart", "watercolour", "monogram", "geometric", "boho", "postcard", "beach", "snapshot"],
    match: /save the date/i,
    invite: [
      w("Save the date", "{name}", "are getting married! A formal invitation will follow."),
      w("Mark your calendar", "{name} are tying the knot", "Keep the day free. Details are on their way."),
      w("तारीख़ याद रखें", "{name}", "विवाह के बंधन में बंधने जा रहे हैं। औपचारिक निमंत्रण शीघ्र ही।", "hi"),
    ],
  },
  {
    id: "reception", group: "weddings", label: "Wedding reception", emoji: "🍾", ...couple,
    designs: ["marble", "geometric", "gardenlights", "starry", "elephants", "peacock", "gatsby", "monogram"],
    match: /wedding reception/i,
    invite: [
      w("Please join us for the wedding reception of", "{name}", "An evening of dinner, music and celebration."),
      w("They've tied the knot", "Celebrate with {name}", "Dinner, dancing and a toast to the newlyweds."),
      w("आशीर्वाद समारोह", "{name}", "नवदंपति को आशीर्वाद देने हेतु आप सपरिवार सादर आमंत्रित हैं।", "hi"),
    ],
  },
  {
    id: "haldi", group: "weddings", label: "Haldi", emoji: "💛", ...couple,
    designs: ["marigold", "garba", "pookalam", "sunshine", "rangoli", "kalash"],
    match: /haldi|\bpithi\b/i,
    invite: [
      w("Sunshine and turmeric", "Haldi Ceremony", "Wear yellow and join us in blessing {name}."),
      w("Get ready to glow", "{name}'s Haldi", "Turmeric, flowers, laughter and old clothes you don't mind losing."),
      w("शुभ हल्दी", "{name} की हल्दी रस्म", "पीले रंग में सजकर आइए और अपना आशीर्वाद दीजिए।", "hi"),
    ],
  },
  {
    id: "mehndi", group: "weddings", label: "Mehndi", emoji: "🌿", ...couple,
    designs: ["peacock", "elephants", "marigold", "boho", "garba", "tropical"],
    match: /mehndi|mehendi/i,
    invite: [
      w("Colour on our hands, love in our hearts", "{name}'s Mehndi", "An afternoon of henna, songs and chaat."),
      w("मेहंदी की रात", "{name} की मेहंदी", "गीत, संगीत और मेहंदी की इस शाम में ज़रूर पधारें।", "hi"),
    ],
  },
  {
    id: "bridal", group: "weddings", label: "Bridal shower", emoji: "👰", who: "The bride", whoExample: "Sara",
    designs: ["teaparty", "stripes", "watercolour", "brunch", "gingham", "roses", "lineart"],
    match: /bridal shower|kitchen tea/i,
    invite: [
      w("Showering the bride", "Bridal Shower for {name}", "Tea, treats and a little advice for the bride-to-be."),
      w("Before she says I do", "Brunch with {name}", "Join us to spoil the bride with love, laughter and cake."),
    ],
    wish: [w("To the bride-to-be", "Congratulations {name}!", "May your marriage be as beautiful as you are today.")],
  },
  {
    id: "hens", group: "weddings", label: "Hen & bachelor party", emoji: "🍸", who: "The bride or groom", whoExample: "Sara",
    designs: ["neon", "cocktail", "disco", "tropical", "bold", "karaoke"],
    match: /\bbachelor|hen (?:do|night|party)|\bstag (?:do|night|party)/i,
    invite: [
      w("One last fling", "{name}'s Last Night of Freedom", "Dress up, turn up and don't tell anyone what happened."),
      w("Team bride", "{name}'s Bachelorette", "Cocktails, dancing and a very early start on the wedding fun."),
      w("Team groom", "{name}'s Bachelor Party", "Good friends, bad dancing and one final night out."),
    ],
  },
  {
    id: "bridesmaid", group: "weddings", label: "Will you be my…", emoji: "💐", who: "Who you're asking", whoExample: "Tanya",
    designs: ["lineart", "roses", "stripes", "kraft", "bloom"],
    wish: [
      w("I can't do this without you", "Will you be my bridesmaid, {name}?", "You've stood by me through everything. Will you stand by me on this day too?"),
      w("I need my best man", "Will you be my best man, {name}?", "You know all my stories. Please don't tell them."),
    ],
  },
  {
    id: "jubilee", group: "weddings", label: "Silver & golden anniversary", emoji: "🥇", who: "The couple", whoExample: "Mom & Dad",
    designs: ["number", "marble", "geometric", "monogram", "vintage", "roses", "gatsby"],
    match: /silver jubilee|golden jubilee/i,
    invite: [
      w("Silver jubilee", "25 Years of {name}", "Join us for an evening of memories, music and thanks."),
      w("Golden jubilee", "50 Years of {name}", "Half a century of love deserves the whole family around the table."),
      w("रजत जयंती", "{name} के 25 वर्ष", "विवाह की रजत जयंती के शुभ अवसर पर आप सादर आमंत्रित हैं।", "hi"),
    ],
    wish: [
      w("Silver jubilee", "25 years, {name}!", "Thank you for showing us what love looks like every day."),
      w("Golden jubilee", "50 years, {name}!", "A lifetime of love, and an example to all of us."),
    ],
  },
  {
    id: "love", group: "weddings", label: "Love note", emoji: "💌", who: "Who it's for", whoExample: "my love",
    designs: ["hearts", "kraft", "roses", "starry", "vintage", "lineart"],
    wish: [
      w("Just because", "I love you, {name}", "Every ordinary day is better because you're in it."),
      w("Still my favourite", "Hello {name}", "I would choose you again, every single time."),
    ],
  },
  // ------------------------------------------------------------- baby, home and family
  {
    id: "gender", group: "family", label: "Gender reveal", emoji: "🎀", who: "The parents-to-be", whoExample: "Neha & Arjun",
    designs: ["teddy", "watercolour", "balloons", "candy", "number", "gingham"],
    match: /gender reveal/i,
    invite: [
      w("He or she?", "What will it be?", "Join {name} to find out. Come dressed for your guess, pink or blue!"),
      w("The big reveal", "Boy or Girl?", "{name} can't wait any longer. Come and find out with them."),
    ],
  },
  {
    id: "newbaby", group: "family", label: "New baby", emoji: "🍼", who: "The baby or the parents", whoExample: "Neha & Arjun",
    designs: ["moon", "teddy", "rainbow", "watercolour", "butterflies", "elephants", "snapshot"],
    wish: [
      w("Welcome, little one", "Congratulations {name}!", "Ten tiny fingers, ten tiny toes and a whole lot of love on the way."),
      w("Hello, world", "{name} has arrived!", "We are over the moon to share our happy news with you."),
      w("नन्हे मेहमान के आगमन पर", "हार्दिक बधाई {name}", "ईश्वर बच्चे को लंबी उम्र और खूब खुशियाँ दे।", "hi"),
    ],
  },
  {
    id: "annaprashan", group: "family", label: "Annaprashan", emoji: "🥣", who: "The baby", whoExample: "Vihaan",
    designs: ["kalash", "lotus", "krishna", "teddy", "marigold", "elephants"],
    match: /annapras|rice ceremony|choroonu|mukhe ?bhaat/i,
    invite: [
      w("A first taste of rice", "{name}'s Annaprashan", "Please join us to bless our little one at the first rice ceremony."),
      w("आप सादर आमंत्रित हैं", "{name} का अन्नप्राशन", "बालक को आशीर्वाद देने हेतु आप सपरिवार पधारें।", "hi"),
    ],
  },
  {
    id: "mundan", group: "family", label: "Mundan", emoji: "👶", who: "The child", whoExample: "Aarav",
    designs: ["om", "kalash", "marigold", "lotus", "kolam"],
    match: /mundan|chudakarana|first haircut/i,
    invite: [
      w("A blessing for our little one", "{name}'s Mundan", "Please join the family for the first haircut ceremony, followed by lunch."),
      w("शुभ मुंडन संस्कार", "{name} का मुंडन", "इस शुभ संस्कार में आपकी उपस्थिति और आशीर्वाद प्रार्थनीय है।", "hi"),
    ],
  },
  {
    id: "brunch", group: "family", label: "Brunch or lunch", emoji: "🍳", who: "",
    designs: ["brunch", "teaparty", "gingham", "lineart", "picnic", "tulips"],
    match: /brunch|sunday lunch|family lunch/i,
    invite: [
      w("Slow mornings are the best", "Sunday Brunch", "Eggs, coffee and nowhere else to be. Come hungry."),
      w("Pull up a chair", "Lunch at Ours", "Simple food, long conversations."),
    ],
  },
  {
    id: "newhome", group: "family", label: "New home wishes", emoji: "🔑", who: "Who has moved", whoExample: "Meera & Kabir",
    designs: ["home", "rustic", "kalash", "gardenlights", "eucalyptus"],
    wish: [
      w("Home sweet home", "Congratulations {name}!", "May your new home be filled with laughter, good food and happy memories."),
      w("गृह प्रवेश की", "हार्दिक शुभकामनाएँ {name}", "आपका नया घर सुख, शांति और समृद्धि से भरा रहे।", "hi"),
    ],
  },
  {
    id: "moving", group: "family", label: "We've moved", emoji: "📦", who: "",
    designs: ["postcard", "home", "blocks", "kraft"],
    wish: [
      w("New address", "We've Moved!", "Same family, new front door. Come and see us soon."),
      w("Boxes everywhere", "Our New Home", "Please update your address book, and bring biscuits when you visit."),
    ],
  },
  // ------------------------------------------------------------- parties
  {
    id: "cocktails", group: "parties", label: "Cocktail evening", emoji: "🍸", who: "",
    designs: ["cocktail", "neon", "marble", "blocks", "tropical", "cheers"],
    match: /cocktail|drinks (?:at|with)|happy hour/i,
    invite: [
      w("Shaken, not stirred", "Cocktail Evening", "Drinks, small plates and good company."),
      w("It's five o'clock somewhere", "Drinks at Ours", "Come straight from work. We'll have something cold ready."),
    ],
  },
  {
    id: "tea", group: "parties", label: "Tea & kitty party", emoji: "🫖", who: "",
    designs: ["teaparty", "gingham", "roses", "stripes", "vintage"],
    match: /tea party|high tea|kitty party/i,
    invite: [
      w("Put the kettle on", "Afternoon Tea", "Scones, sandwiches and all the news."),
      w("Ladies, it's time", "Kitty Party", "Snacks, tambola and plenty of gossip."),
    ],
  },
  {
    id: "gamenight", group: "parties", label: "Game night", emoji: "🎲", who: "",
    designs: ["games", "gaming", "blocks", "pizza"],
    match: /games? night|card party|teen patti|tambola|housie|board games/i,
    invite: [
      w("May the odds be with you", "Game Night", "Cards, board games and snacks. Bring your best poker face."),
      w("Shuffle and deal", "Cards Evening", "A friendly game, good food and no hard feelings."),
      w("Player two needed", "Gaming Night", "Bring a controller and something to snack on."),
    ],
  },
  {
    id: "movienight", group: "parties", label: "Movie night", emoji: "🎬", who: "",
    designs: ["movie", "starry", "neon", "pizza"],
    match: /movie night|film night/i,
    invite: [
      w("Lights, camera, popcorn", "Movie Night", "We'll bring the film and the popcorn. You bring a blanket."),
      w("Under the stars", "Outdoor Cinema", "A big screen, warm drinks and a good film in the garden."),
    ],
  },
  {
    id: "pizzaparty", group: "parties", label: "Pizza party", emoji: "🍕", who: "",
    designs: ["pizza", "gaming", "bold", "picnic"],
    match: /pizza (?:party|night)/i,
    invite: [
      w("Slice, slice, baby", "Pizza Party", "Make your own, or just eat ours. Everyone gets the big slice."),
      w("Any way you slice it", "Pizza at Ours", "Hot pizza, cold drinks and good friends."),
    ],
  },
  {
    id: "dance", group: "parties", label: "Music & dance", emoji: "🪩", who: "",
    designs: ["disco", "karaoke", "music", "seventies", "neon"],
    match: /karaoke|\bdisco\b|dance party|dj night/i,
    invite: [
      w("Turn it up", "Dance Party", "Shoes you can dance in are strongly advised."),
      w("Pass the mic", "Karaoke Night", "No talent needed. Loud singing is."),
      w("Peace, love and bell-bottoms", "Seventies Night", "Dig out the flares. The best outfit wins a prize."),
      w("Drop the needle", "Vinyl Evening", "Bring a favourite record and we'll bring the snacks."),
    ],
  },
  {
    id: "poolparty", group: "parties", label: "Pool & beach party", emoji: "🏖️", who: "",
    designs: ["pool", "beach", "tropical", "sea", "sunshine"],
    match: /pool party|beach party/i,
    invite: [
      w("Make a splash", "Pool Party", "Bring a towel, sunscreen and your best cannonball."),
      w("Sun, sand and snacks", "Beach Day", "We'll bring the food. You bring the frisbee."),
      w("Aloha", "Luau Night", "Flowers in your hair and sand between your toes."),
    ],
  },
  {
    id: "garden", group: "parties", label: "Garden party", emoji: "🌳", who: "",
    designs: ["gardenlights", "tulips", "rustic", "butterflies", "bloom", "watercolour"],
    match: /garden party|lawn party/i,
    invite: [
      w("Under the fairy lights", "Garden Party", "A long table, warm lights and everyone we like best."),
      w("Out on the lawn", "An Evening in the Garden", "Come for the food, stay for the stars."),
    ],
  },
  {
    id: "fiestanight", group: "parties", label: "Fiesta & theme night", emoji: "🪅", who: "",
    designs: ["fiesta", "tropical", "seventies", "circus"],
    match: /fiesta|theme (?:night|party)|cinco de mayo|carnival/i,
    invite: [
      w("Let's taco 'bout it", "Fiesta Night", "Tacos, music and bright colours. Come hungry."),
      w("Roll up, roll up", "Carnival Night", "Games, treats and prizes for all ages."),
    ],
  },
  {
    id: "matchday", group: "parties", label: "Match day", emoji: "🏏", who: "",
    designs: ["cricket", "football", "basketball", "racing", "grill"],
    match: /match (?:day|screening)|\bfinal screening|super bowl|world cup|\bipl\b/i,
    invite: [
      w("Big screen, bigger snacks", "Match Day at Ours", "Wear your colours and bring your loudest voice."),
      w("Howzat!", "Cricket & Chai", "We've saved you a good seat for the big match."),
      w("Kick-off is close", "Watch the Final With Us", "Snacks are ready. Nerves are not."),
    ],
  },
  {
    id: "sportsday", group: "parties", label: "Family sports & tournaments", emoji: "⚽", who: "",
    designs: ["trophy", "football", "cricket", "basketball", "racing"],
    match: /family olympics|cousins.* tournament/i,
    invite: [
      w("Lace up", "Family Sports Day", "Races for all ages, and a trophy for the winning team."),
      w("Who will lift the cup?", "Cousins' Tournament", "Pick your team and bring water. Lunch is on us."),
    ],
  },
  {
    id: "camp", group: "parties", label: "Camping & bonfire", emoji: "🏕️", who: "",
    designs: ["camping", "bonfire", "starry", "autumn"],
    match: /camping|camp ?out|bonfire/i,
    invite: [
      w("Into the wild", "Family Campout", "Tents, torches and toasted marshmallows. We'll send a packing list."),
      w("Gather round", "Bonfire Night", "Warm drinks, old songs and stories by the fire."),
    ],
  },
  {
    id: "trip", group: "parties", label: "Trip & travel plan", emoji: "🧳", who: "",
    designs: ["postcard", "beach", "pilot", "backwaters", "camping"],
    match: /family trip|road trip|holiday plan/i,
    invite: [
      w("Pack your bags", "Family Trip", "We've picked the dates. Tell us if you're in!"),
      w("Wheels up", "Weekend Away", "Good views, good food and absolutely no work."),
    ],
  },
  // ------------------------------------------------------------- ceremonies
  {
    id: "upanayanam", group: "faith", label: "Upanayanam & thread ceremony", emoji: "🧵", who: "The boy", whoExample: "Aditya",
    designs: ["om", "kalash", "kolam", "lotus", "marigold"],
    match: /upanayan|thread ceremony|janeu|yagnopavit|vratabandh|\bmunj\b/i,
    invite: [
      w("With the blessings of our elders", "{name}'s Upanayanam", "Please join us for the sacred thread ceremony, followed by lunch."),
      w("यज्ञोपवीत संस्कार", "{name}", "के उपनयन संस्कार पर आप सपरिवार सादर आमंत्रित हैं।", "hi"),
    ],
  },
  {
    id: "halfsaree", group: "faith", label: "Half saree ceremony", emoji: "🥻", who: "The girl", whoExample: "Sahithi",
    designs: ["peacock", "elephants", "lotus", "pookalam", "kalash"],
    match: /half ?saree|langa voni|ritu ?kala|ritusuddhi/i,
    invite: [
      w("A special day for our daughter", "{name}'s Half Saree Ceremony", "Please join us to bless her as she begins a new chapter."),
      w("With love and pride", "Celebrating {name}", "Your blessings will make this day complete. Lunch will follow."),
    ],
  },
  {
    id: "satyanarayan", group: "faith", label: "Satyanarayan Katha", emoji: "🕉️", who: "",
    designs: ["om", "kalash", "lotus", "marigold", "diyas"],
    match: /satya ?narayan/i,
    invite: [
      w("With devotion", "Satyanarayan Puja", "Please join us for the katha, aarti and prasad."),
      w("॥ श्री सत्यनारायणाय नमः ॥", "श्री सत्यनारायण कथा", "कथा श्रवण एवं प्रसाद हेतु आप सपरिवार सादर आमंत्रित हैं।", "hi"),
    ],
  },
  {
    id: "matakichowki", group: "faith", label: "Jagran & bhajan evening", emoji: "🔔", who: "",
    designs: ["trishul", "diyas", "golden", "marigold", "krishna"],
    match: /jagran|chowki|bhajan|kirtan|sunderkand|akhand path/i,
    invite: [
      w("Jai Mata Di", "Mata Ki Chowki", "An evening of bhajans and prayers, followed by prasad."),
      w("An evening of devotion", "Bhajan Sandhya", "Come and sing with us. Dinner will be served afterwards."),
      w("॥ जय माता दी ॥", "माता की चौकी", "भजन, आरती एवं प्रसाद हेतु आप सपरिवार सादर आमंत्रित हैं।", "hi"),
    ],
  },
  {
    id: "christening", group: "faith", label: "Christening & baptism", emoji: "🕊️", who: "The child", whoExample: "Noah",
    designs: ["dove", "watercolour", "lineart", "moon", "eucalyptus"],
    match: /christening|baptism|baby dedication/i,
    invite: [
      w("With thankful hearts", "{name}'s Christening", "Please join us at the church, and for lunch afterwards."),
      w("Please join us for", "The Baptism of {name}", "We would love you to share this special day with us."),
    ],
    wish: [w("On your christening", "God bless you, {name}", "May you always be surrounded by faith, hope and love.")],
  },
  {
    id: "communion", group: "faith", label: "Communion & confirmation", emoji: "✝️", who: "The child", whoExample: "Maria",
    designs: ["dove", "geometric", "lineart", "marble"],
    match: /communion|confirmation (?:mass|service)/i,
    invite: [
      w("Please join us for", "{name}'s First Communion", "Mass, followed by lunch with the family."),
      w("With joy we invite you to", "{name}'s Confirmation", "Your prayers and company would mean so much to us."),
    ],
    wish: [w("On your First Communion", "God bless you, {name}", "May this day stay with you always.")],
  },
  {
    id: "mitzvah", group: "faith", label: "Bar & bat mitzvah", emoji: "✡️", who: "Whose day it is", whoExample: "Eli",
    designs: ["geometric", "marble", "starry", "blocks", "disco"],
    match: /(?:bar|bat|b'nai) mitzvah/i,
    invite: [
      w("With pride and joy", "{name}'s Bar Mitzvah", "Please join us for the service, and to celebrate afterwards."),
      w("With pride and joy", "{name}'s Bat Mitzvah", "Please join us for the service, and to celebrate afterwards."),
    ],
    wish: [w("Mazel tov", "Congratulations {name}!", "We are so proud of the person you are becoming.")],
  },
  {
    id: "iftar", group: "faith", label: "Iftar", emoji: "🌙", who: "",
    designs: ["crescent", "starry", "moonrise", "geometric"],
    match: /iftar|iftaar/i,
    invite: [
      w("Ramadan Mubarak", "Iftar at Our Home", "Please join us to break the fast together."),
      w("In the spirit of Ramadan", "An Evening of Iftar", "Dates, prayers and a table full of good food."),
    ],
  },
  {
    id: "memorial", group: "faith", label: "Prayer meeting & memorial", emoji: "🕯️", who: "In memory of", whoExample: "Shri R. K. Rao",
    designs: ["candlelight", "bodhi", "classic", "eucalyptus", "lotus", "dove"],
    match: /prayer meet|memorial(?! day)|shraddh|uthala|\bchautha\b|besna|terahvi/i,
    invite: [
      w("In loving memory", "{name}", "Please join the family for a prayer meeting to remember a life that touched us all."),
      w("Celebrating the life of", "{name}", "We will gather to share memories, prayers and gratitude."),
      w("श्रद्धांजलि सभा", "{name}", "की पुण्य स्मृति में आयोजित प्रार्थना सभा में आप सादर आमंत्रित हैं।", "hi"),
    ],
  },
  // ------------------------------------------------------------- festivals
  {
    id: "janmashtami", group: "festivals", label: "Janmashtami", emoji: "🦚", who: "",
    designs: ["krishna", "peacock", "lotus"], match: /janmashtami|gokulashtami|जन्माष्टमी/i,
    invite: [w("Hare Krishna", "Janmashtami at Our Home", "Bhajans, jhula and prasad at midnight. Little Krishnas and Radhas are welcome.")],
    wish: [
      w("Jai Shri Krishna", "Happy Janmashtami", "May Krishna's flute fill your home with love, joy and peace."),
      w("श्री कृष्ण", "जन्माष्टमी की शुभकामनाएँ", "कान्हा की कृपा आप और आपके परिवार पर सदा बनी रहे।", "hi"),
    ],
  },
  {
    id: "shivratri", group: "festivals", label: "Maha Shivratri", emoji: "🔱", who: "",
    designs: ["trishul", "lotus"], match: /shiv ?a?ratri|शिवरात्रि/i,
    invite: [w("Om Namah Shivaya", "Maha Shivratri Puja", "Join us for prayers, bhajans and prasad through the evening.")],
    wish: [
      w("Om Namah Shivaya", "Happy Maha Shivratri", "May Lord Shiva bless you with strength, peace and good health."),
      w("ॐ नमः शिवाय", "महाशिवरात्रि की शुभकामनाएँ", "भोलेनाथ आपकी हर मनोकामना पूर्ण करें।", "hi"),
    ],
  },
  {
    id: "durgapuja", group: "festivals", label: "Durga Puja & Dussehra", emoji: "🌺", who: "",
    designs: ["trishul", "om", "marigold", "rangoli"], match: /durga|dussehra|vijaya ?dashami|दशहरा/i,
    invite: [w("Maa is coming home", "Durga Puja", "Join us for anjali, bhog and an evening of dhak and dance.")],
    wish: [
      w("Shubho Bijoya", "Happy Durga Puja", "May Maa Durga bless you and your family with courage and joy."),
      w("Good always wins", "Happy Dussehra", "Wishing you the strength to win every battle this year."),
      w("विजयादशमी की", "हार्दिक शुभकामनाएँ", "असत्य पर सत्य की जीत का यह पर्व आपके जीवन में नई ऊर्जा लाए।", "hi"),
    ],
  },
  {
    id: "garbanight", group: "festivals", label: "Garba night", emoji: "🥢", who: "",
    designs: ["garba", "rangoli", "marigold"], match: /garba|dandiya/i,
    invite: [
      w("Nine nights of dance", "Garba Night", "Chaniya cholis, kediyus and comfortable feet. Dandiya sticks provided."),
      w("गरबे की रात", "डांडिया रास", "रंग-बिरंगे परिधान में सजकर आइए और झूम उठिए।", "hi"),
    ],
  },
  {
    id: "karwachauth", group: "festivals", label: "Karva Chauth", emoji: "🌕", who: "",
    designs: ["moonrise", "diyas", "peacock"], match: /kar[vw]a ?chauth|करवा चौथ/i,
    invite: [w("Waiting for the moon", "Karva Chauth Puja", "Join us for the katha and to break the fast together at moonrise.")],
    wish: [
      w("May the moon rise early", "Happy Karva Chauth", "Wishing you both a lifetime of love and togetherness."),
      w("करवा चौथ की", "हार्दिक शुभकामनाएँ", "आपका प्रेम और विश्वास चाँद की तरह सदा चमकता रहे।", "hi"),
    ],
  },
  {
    id: "bhaidooj", group: "festivals", label: "Bhai Dooj", emoji: "🪔", who: "Brother or sister", whoExample: "Aarav",
    designs: ["diyas", "marigold", "rakhi"], match: /bhai ?(?:dooj|duj|tika|phonta)|bhau ?beej|भाई दूज/i,
    wish: [
      w("For the best brother", "Happy Bhai Dooj {name}", "You've had my back since day one. May yours always be protected."),
      w("भाई दूज की", "हार्दिक शुभकामनाएँ {name}", "भाई-बहन का यह स्नेह सदा बना रहे।", "hi"),
    ],
  },
  {
    id: "chhath", group: "festivals", label: "Chhath Puja", emoji: "🌅", who: "",
    designs: ["pongal", "backwaters", "diyas"], match: /chhath|छठ/i,
    invite: [w("Jai Chhathi Maiya", "Chhath Puja", "Join us at the ghat for the evening and morning arghya.")],
    wish: [
      w("Jai Chhathi Maiya", "Happy Chhath Puja", "May the rising sun bring light and good health to your family."),
      w("छठ महापर्व की", "हार्दिक शुभकामनाएँ", "सूर्य देव और छठी मैया की कृपा आप पर बनी रहे।", "hi"),
    ],
  },
  {
    id: "lohri", group: "festivals", label: "Lohri", emoji: "🔥", who: "",
    designs: ["bonfire", "dhol", "kites"], match: /lohri|लोहड़ी/i,
    invite: [w("Sundri mundriye ho!", "Lohri at Our Place", "Bonfire, bhangra, rewri and peanuts. Wrap up warm.")],
    wish: [
      w("Warm wishes", "Happy Lohri", "May the bonfire burn away all worries and light up the year ahead."),
      w("लोहड़ी की", "लख-लख बधाइयाँ", "यह लोहड़ी आपके घर खुशियाँ और समृद्धि लाए।", "hi"),
    ],
  },
  {
    id: "pongalfest", group: "festivals", label: "Pongal", emoji: "🍚", who: "",
    designs: ["pongal", "kolam", "kalash"], match: /pongal/i,
    invite: [w("Pongalo Pongal!", "Pongal Celebration", "Join us as the pot boils over with sweet rice, sugarcane and good cheer.")],
    wish: [
      w("Pongalo Pongal!", "Happy Pongal", "May your year overflow with health, wealth and happiness."),
      w("With harvest greetings", "Iniya Pongal Nalvazhthukkal", "Wishing you a sweet and plentiful Pongal."),
    ],
  },
  {
    id: "onam", group: "festivals", label: "Onam", emoji: "🌼", who: "",
    designs: ["pookalam", "backwaters", "elephants"], match: /\bonam\b/i,
    invite: [w("Maveli is coming", "Onam Sadya", "A pookalam at the door and a full feast on a banana leaf. Come hungry.")],
    wish: [
      w("With love from our home", "Happy Onam", "May King Mahabali bring joy, plenty and togetherness to your family."),
      w("Ellavarkkum", "Onam Ashamsakal", "Wishing you flowers, feasts and a full house."),
    ],
  },
  {
    id: "vishu", group: "festivals", label: "Vishu", emoji: "🌻", who: "",
    designs: ["kalash", "krishna", "pookalam"], match: /\bvishu\b/i,
    wish: [
      w("A golden beginning", "Happy Vishu", "May your first sight of the year bring light and plenty."),
      w("Ellavarkkum", "Vishu Ashamsakal", "Wishing you a year as bright as the kanikonna."),
    ],
  },
  {
    id: "ugadi", group: "festivals", label: "Ugadi & Gudi Padwa", emoji: "🥭", who: "",
    designs: ["kalash", "kolam", "rangoli"], match: /ugadi|yugadi|gudi ?padwa|गुढी/i,
    invite: [w("A new year begins", "Ugadi Lunch", "Ugadi pachadi, holige and a new year to welcome together.")],
    wish: [
      w("New year, new hope", "Happy Ugadi", "Six flavours for a full life. May the sweet ones last the longest."),
      w("Marathi New Year", "Happy Gudi Padwa", "May the Gudi at your door bring victory and good fortune."),
      w("Ugadi", "Shubhakankshalu", "May the new year bring you health and happiness."),
    ],
  },
  {
    id: "baisakhi", group: "festivals", label: "Baisakhi", emoji: "🌾", who: "",
    designs: ["dhol", "golden", "sunshine"], match: /\b[bv]ai?sakhi|बैसाखी/i,
    invite: [w("Bring your bhangra", "Baisakhi Mela", "Dhol, food and dancing to celebrate the harvest.")],
    wish: [
      w("Wah! The harvest is here", "Happy Baisakhi", "May your fields be golden and your heart full."),
      w("बैसाखी की", "लख-लख बधाइयाँ", "यह पर्व आपके जीवन में खुशहाली लाए।", "hi"),
    ],
  },
  {
    id: "gurpurab", group: "festivals", label: "Gurpurab", emoji: "🛕", who: "",
    designs: ["golden", "diyas"], match: /gurpurab|guru nanak|gurupurab|गुरु ?नानक/i,
    invite: [w("Waheguru Ji Ka Khalsa", "Gurpurab Path & Langar", "Please join us for path, kirtan and langar.")],
    wish: [
      w("With folded hands", "Happy Gurpurab", "May Guru Nanak Dev Ji's light guide you on the path of truth and kindness."),
      w("गुरुपर्व की", "लख-लख बधाइयाँ", "वाहेगुरु जी की कृपा आप पर सदा बनी रहे।", "hi"),
    ],
  },
  {
    id: "buddha", group: "festivals", label: "Buddha Purnima", emoji: "🪷", who: "",
    designs: ["bodhi", "lotus", "candlelight"], match: /buddha|vesak|wesak/i,
    wish: [
      w("Peace comes from within", "Happy Buddha Purnima", "May you find calm in your heart and kindness on your way."),
      w("बुद्ध पूर्णिमा की", "हार्दिक शुभकामनाएँ", "शांति, करुणा और ज्ञान का प्रकाश आपके जीवन में सदा रहे।", "hi"),
    ],
  },
  {
    id: "mahavir", group: "festivals", label: "Mahavir Jayanti & Paryushan", emoji: "🤲", who: "",
    designs: ["lotus", "bodhi", "golden"], match: /mahavir|paryushan|samvatsari/i,
    wish: [
      w("Live and let live", "Happy Mahavir Jayanti", "May the message of non-violence and truth light your way."),
      w("With folded hands", "Micchami Dukkadam", "If we have hurt you in any way, knowingly or not, we ask for your forgiveness."),
    ],
  },
  {
    id: "ramnavami", group: "festivals", label: "Ram Navami & Hanuman Jayanti", emoji: "🏹", who: "",
    designs: ["om", "marigold", "diyas"], match: /ram ?a? ?navami|hanuman|राम ?नवमी/i,
    wish: [
      w("Jai Shri Ram", "Happy Ram Navami", "May Lord Ram's blessings bring strength and harmony to your home."),
      w("जय श्री राम", "राम नवमी की शुभकामनाएँ", "प्रभु श्री राम की कृपा आप पर सदा बनी रहे।", "hi"),
      w("Jai Bajrangbali", "Happy Hanuman Jayanti", "Wishing you courage, devotion and good health."),
    ],
  },
  {
    id: "navroz", group: "festivals", label: "Navroz", emoji: "🌷", who: "",
    designs: ["tulips", "watercolour", "bloom"], match: /navroz|nowruz|nauroz|parsi new year/i,
    invite: [w("Spring is here", "Navroz Lunch", "Join us at a table set for spring and a brand new year.")],
    wish: [w("A new day", "Navroz Mubarak", "May the new year bloom with health, happiness and good friends.")],
  },
  {
    id: "ramadan", group: "festivals", label: "Ramadan", emoji: "☪️", who: "",
    designs: ["starry", "crescent", "moonrise"], match: /ramadan|ramzan|ramazan/i,
    wish: [
      w("Wishing you a blessed", "Ramadan Kareem", "May this month bring peace to your heart and light to your home."),
      w("To you and your family", "Ramadan Mubarak", "May your fasts and prayers be accepted."),
    ],
  },
  {
    id: "goodfriday", group: "festivals", label: "Good Friday & Lent", emoji: "✝️", who: "",
    designs: ["dove", "classic"], match: /good friday|palm sunday/i,
    wish: [w("With quiet hearts", "A Blessed Good Friday", "May you find hope, comfort and peace today.")],
  },
  {
    id: "stpatrick", group: "festivals", label: "St Patrick's Day", emoji: "☘️", who: "",
    designs: ["clover"], match: /st\.? patrick/i,
    invite: [w("Wear something green", "St Patrick's Party", "Good music, good food and maybe a pot of gold.")],
    wish: [w("The luck of the Irish to you", "Happy St Patrick's Day", "May your pockets be heavy and your heart be light.")],
  },
  {
    id: "holidays", group: "festivals", label: "Winter party", emoji: "☃️", who: "",
    designs: ["jumper", "snowman", "winter", "wreath"], match: /secret santa|holiday party|ugly sweater|winter party/i,
    invite: [
      w("The sillier the better", "Christmas Jumper Party", "Wear your loudest knitwear. There is a prize."),
      w("Shh, it's a secret", "Secret Santa", "Bring one wrapped present. We'll bring the mince pies."),
      w("Snow or no snow", "Winter Party", "Hot chocolate, warm company and cosy socks."),
    ],
    wish: [
      w("Warm wishes", "Happy Holidays", "May your days be cosy and your cup always full."),
      w("From our home to yours", "Season's Greetings", "Wishing you peace, rest and a bright new year."),
    ],
  },
  // ------------------------------------------------------------- kind words
  {
    id: "goodluck", group: "kind", label: "Good luck", emoji: "🍀", who: "Who it's for", whoExample: "Kavya",
    designs: ["clover", "pilot", "bold", "school", "sunshine"],
    wish: [
      w("You've got this", "Good Luck {name}!", "You've worked so hard. Take a deep breath and show them what you can do."),
      w("Fingers and toes crossed", "Go for it, {name}!", "Whatever happens, we're proud of you already."),
      w("परीक्षा के लिए", "ढेरों शुभकामनाएँ {name}", "आपकी मेहनत ज़रूर रंग लाएगी।", "hi"),
    ],
  },
  {
    id: "sorry", group: "kind", label: "Sorry", emoji: "🥺", who: "Who it's for", whoExample: "Rohan",
    designs: ["pets", "teddy", "kraft", "lineart"],
    wish: [
      w("I got it wrong", "I'm Sorry, {name}", "I should have done better. I hope you can forgive me."),
      w("From the bottom of my heart", "Sorry, {name}", "Can we talk? I'll bring the tea."),
    ],
  },
  {
    id: "missyou", group: "kind", label: "Miss you", emoji: "💭", who: "Who it's for", whoExample: "Nani",
    designs: ["postcard", "starry", "kraft", "beach", "snapshot"],
    wish: [
      w("Across the miles", "Miss You, {name}", "Home isn't quite the same without you. Come back soon."),
      w("Thinking of you", "Hello from here, {name}", "Just wanted you to know you're on our minds."),
    ],
  },
  {
    id: "friends", group: "kind", label: "Friendship Day", emoji: "🤝", who: "Your friend", whoExample: "Zoya",
    designs: ["seventies", "terrazzo", "blocks", "candy", "bold"], match: /friendship day/i,
    wish: [
      w("For my favourite person", "Happy Friendship Day {name}", "Thank you for the laughs, the listening and all the bad ideas."),
      w("Lucky me", "Thanks for being you, {name}", "Friends like you make everything better."),
    ],
  },
  {
    id: "siblings", group: "kind", label: "Grandparents, brothers & sisters", emoji: "🧓", who: "Who it's for", whoExample: "Dadi & Dadu",
    designs: ["vintage", "snapshot", "tulips", "rustic", "gingham"], match: /grandparents?'? day|siblings?'? day|(?:brother|sister)s?'?s? day/i,
    wish: [
      w("With all our love", "Happy Grandparents' Day {name}", "Thank you for the stories, the sweets and the endless love."),
      w("Partners in crime", "Happy Siblings Day {name}", "I'd never have had half the fun, or half the trouble, without you."),
    ],
  },
  {
    id: "women", group: "kind", label: "Women's Day", emoji: "💜", who: "", designs: ["lineart", "tulips", "watercolour", "bold"], match: /women'?s day/i,
    wish: [
      w("To the women who hold us together", "Happy Women's Day", "Thank you for your strength, your warmth and everything you do."),
      w("महिला दिवस की", "हार्दिक शुभकामनाएँ", "आपकी शक्ति और स्नेह को हमारा नमन।", "hi"),
    ],
  },
  {
    id: "bonvoyage", group: "kind", label: "Bon voyage", emoji: "✈️", who: "Who is travelling", whoExample: "Ishaan",
    designs: ["pilot", "postcard", "beach", "sea"],
    match: /send.?off|bon voyage/i,
    invite: [w("Off on an adventure", "{name}'s Send-off", "Come and say goodbye before the bags are packed.")],
    wish: [
      w("Bon voyage", "Safe travels, {name}!", "Take lots of photos, eat everything and call home."),
      w("शुभ यात्रा", "{name}, यात्रा मंगलमय हो", "खूब घूमिए, और अपना ध्यान रखिए।", "hi"),
    ],
  },
  {
    id: "encourage", group: "kind", label: "Thinking of you", emoji: "🌤️", who: "Who it's for", whoExample: "Meera",
    designs: ["watercolour", "butterflies", "tulips", "bodhi", "bloom"],
    wish: [
      w("One day at a time", "Thinking of You, {name}", "You don't have to do this alone. We're only a phone call away."),
      w("A little reminder", "You're doing great, {name}", "Be as kind to yourself as you are to everyone else."),
    ],
  },
  // ------------------------------------------------------------- school, work and community
  {
    id: "teachers", group: "work", label: "Teacher's Day", emoji: "🍎", who: "The teacher", whoExample: "Mrs Iyer",
    designs: ["school", "bodhi", "bloom", "classic"], match: /teachers?'?s? day|guru ?purnima|शिक्षक दिवस/i,
    wish: [
      w("To a wonderful teacher", "Thank you, {name}", "For your patience, your kindness and everything you taught us."),
      w("शिक्षक दिवस की", "हार्दिक शुभकामनाएँ {name}", "आपके ज्ञान और स्नेह के लिए हृदय से धन्यवाद।", "hi"),
      w("With respect and gratitude", "Happy Guru Purnima {name}", "Thank you for lighting the way."),
    ],
  },
  {
    id: "backtoschool", group: "work", label: "School event", emoji: "🎒", who: "",
    designs: ["school", "art", "trophy", "music", "blocks"],
    invite: [
      w("Please join us for", "Annual Day", "Our children have practised for weeks. Come and cheer them on."),
      w("Curtain up", "School Play", "Seats are filling fast. Refreshments in the interval."),
      w("Hear them play", "Music Recital", "An evening of music by our young performers."),
    ],
  },
  {
    id: "results", group: "work", label: "Exam results", emoji: "📜", who: "Who did well", whoExample: "Kavya",
    designs: ["trophy", "grad", "school", "confetti"],
    wish: [
      w("All that hard work", "Well done, {name}!", "We are so proud of you. Enjoy this moment, you earned it."),
      w("शानदार सफलता पर", "बहुत-बहुत बधाई {name}", "आपकी मेहनत ने सबका नाम रोशन किया।", "hi"),
    ],
  },
  {
    id: "newjob", group: "work", label: "New job & promotion", emoji: "💼", who: "Who it's for", whoExample: "Rohan",
    designs: ["blocks", "bold", "trophy", "cheers", "terrazzo"],
    wish: [
      w("Onwards and upwards", "Congratulations {name}!", "They're lucky to have you. Go and do great things."),
      w("New desk, new adventures", "Good luck, {name}!", "Wishing you kind colleagues and short meetings."),
    ],
  },
  {
    id: "office", group: "work", label: "Office party", emoji: "🏢", who: "",
    designs: ["blocks", "bold", "cocktail", "terrazzo", "disco"],
    match: /office party|team (?:lunch|dinner|outing)/i,
    invite: [
      w("Laptops down", "Team Party", "You've earned it. Food and drinks are on us."),
      w("Out of office", "Team Lunch", "One table, no slides and no agenda."),
    ],
  },
  {
    id: "opening", group: "work", label: "Shop or office opening", emoji: "✂️", who: "The business", whoExample: "Rao Bakery",
    designs: ["stripes", "bold", "kalash", "marble", "blocks"],
    match: /inaugurat|grand opening|shop opening/i,
    invite: [
      w("We're open!", "Grand Opening of {name}", "Join us as we cut the ribbon. Refreshments will be served."),
      w("शुभ उद्घाटन", "{name}", "के शुभ उद्घाटन के अवसर पर आप सादर आमंत्रित हैं।", "hi"),
    ],
  },
  {
    id: "community", group: "work", label: "Society & neighbours", emoji: "🏘️", who: "",
    designs: ["terrazzo", "picnic", "sunshine", "seventies", "blocks"],
    match: /society (?:meeting|event)|\bagm\b|block party|neighbou?rs/i,
    invite: [
      w("Hello, neighbours", "Block Party", "Bring a dish and a chair. We'll bring the music."),
      w("All residents welcome", "Society Get-together", "Come and meet the people behind the doors."),
    ],
  },
  {
    id: "charity", group: "work", label: "Fundraiser & volunteering", emoji: "🎗️", who: "",
    designs: ["kraft", "dove", "sunshine", "watercolour"],
    match: /fundraiser|charity|donation drive|volunteer|bake sale/i,
    invite: [
      w("Every little helps", "Charity Fundraiser", "Come for the food and games. Everything we raise goes to a good cause."),
      w("Bake it, buy it, eat it", "Bake Sale", "Home-made treats for a good cause."),
    ],
  },
  {
    id: "bookclub", group: "work", label: "Book club & workshop", emoji: "📚", who: "",
    designs: ["vintage", "lineart", "teaparty", "art", "bodhi"],
    match: /book club/i,
    invite: [
      w("Chapter one", "Book Club", "Come even if you didn't finish it. There will be cake."),
      w("Learn something new", "Workshop", "A relaxed session for beginners. All materials provided."),
      w("Breathe in, breathe out", "Morning Yoga", "Bring a mat and a bottle of water."),
    ],
  },
];
