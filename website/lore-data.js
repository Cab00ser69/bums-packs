/* The words on https://mcbums.net/lore. Change any of them here.
   Barb, Bob and their bar are Crystal's: her wishes win. This repository is public: no players' names, no private stories, no surprises nobody has opened yet.
   The font has only plain letters: no accents, no curly double quotes. After a change: node tests/fresh.mjs fix */

/* Barb's ten cats, the way they work at the cafe in the game: [what they do, [cats]]. Pictures: lore/cat-<name>.webp */
const CATS = [
  ['The welcome desk. One slow blink, then a nap.', ['Clover', 'Maple']],
  ['The upstairs meeting. Ginger took the sunny spot.', ['Waffles', 'Cinnamon', 'Ginger']],
  ['Nap testing. Every test needs a second nap.', ['Toffee', 'Crumpet']],
  ['The Crumb Patrol. They say: more cookies.', ['Butterscotch', 'Nutmeg', 'Honey']],
];

/* Barb's diary, one page each: [the day, [what she wrote, ...], the cat who sat on that page] */
const DIARY = [
  ['Monday', ['Clover and Maple ran the welcome desk today. One guest. One slow blink. Then they slept until closing.', "Best staff I've ever had."], 'clover'],
  ['Tuesday', ["Made a heart in Bob's latte. He looked at it for a very long time, so I panicked and told him it was a cat.", 'He said the ears were lovely.', 'It had no ears.'], 'maple'],
  ['Wednesday', ['Ginger took the sunny spot from Waffles. Waffles took it back. Cinnamon called a meeting.', 'All three are asleep in the meeting. In the sunny spot.'], 'ginger'],
  ['Thursday', ['The cats saved Bob the seat next to mine again. I have no idea who taught them that.', '(One minute. Two fish.)'], 'crumpet'],
  ['Friday', ["Went over to Bob's after closing. I only go for the lemonade.", 'He cuts the lemon into a little star now. I never asked for a star.', 'I think about the star a lot.'], 'honey'],
  ['Saturday', ['Looked at the real stars with Bob, out on his deck. I said that one looks like Nutmeg.', "He said Nutmeg is all the dark bits in between, keeping the stars from falling out.", 'I had to look at my shoes for a while.'], 'nutmeg'],
  ['Sunday', ['Bob walked me home the long way. Past the fountain. One slow dance. Good night at my door.', 'Told the cats all about it. Butterscotch wanted to hear it twice.'], 'butterscotch'],
  ['Monday again', ['Magnus says Bob drinks his coffee black. He always has.', 'He has ordered a latte here every single day.', "Made a heart in today's. Didn't say it was a cat."], 'toffee'],
  ['Tuesday again', ['The whole town is talking about Bob. A piglin walked into his bar, and Bob taught him to talk.', 'I told him he was a hero. He said he only poured a drink, and went to wash a glass.', 'The glass was clean. His ears were pink.'], 'waffles'],
  ['Wednesday again', ["Pemberton's shop is open! Bob helped with all of it, then told everybody Pemberton did it himself. Bob clapped the longest.", 'Tonight I started a list of everything that is wrong with Bob.', 'The list is empty. Cinnamon is asleep on it.'], 'cinnamon'],
];

/* A few of Bob's drinks: [name, picture, how it happened, what it does in the game] */
const DRINKS = [
  ['Aurora Fizz', 'aurora', 'Left a glass out under the northern lights. Forgot about it.', 'You see in the dark, and glow a little.'],
  ['Cloud Nine Cooler', 'cloud', "Sneezed while pouring. It still hasn't come down.", 'You jump high and land softly.'],
  ['Wobbly Wizard', 'wizard', 'Shook it on the wobbly table. Fixed the table. Guests asked for it back.', 'You wobble, then you get lucky.'],
  ['Netherlight Negroni', 'nether', 'Somebody came up the stairs on fire. This was the nearest glass.', "You don't burn."],
];

/* Old McBums's song: [the animal, the noise it makes], the same ones he sings in the game */
const SONG = [['cow', 'moo'], ['goat', 'AAAAH'], ['duck', 'quack'], ['creeper', 'sss'], ['penguin', 'honk'], ['tractor', 'putt'], ['teenager', 'ugh']];

/* Pemberton the Piglin's five shelves: [the sign on it, what stands there, what he says about it]. The same things and words as in the game. */
const SHELVES = [
  ['Blocks', 'Magma Blocks', 'My cousins run over it. My cousins say ow a lot.'],
  ['Plants', 'Warped Fungus', 'Hoglins hate this one. So it is a good one.'],
  ['Useful things', 'Saddle', 'It is for the strider. Please do not look at me like that.'],
  ['Mini buildings', 'Portal', 'It does not open. I checked twice, and I knocked.'],
  ['Rare things', 'Dried Ghast', 'It looks sad. It is not sad. It is a raisin.'],
];

/* Who stands in Bob's section next to him */
const BOBS = [
    ["magnus", "Magnus the Maitre d'", "Making a whole room sit up straighter.", "Ben carries the ice. I carry the room.", "The ad asked for one may true dee. Ben applied too. He thought it was a sandwich. Sit down at Bob's in town and ask Magnus for the whole story.", ["Bob's notes from the fancy French restaurant", [
      ["7:00", "Nobody in here is on fire. Strange place."],
      ["7:02", "Somebody in gloves said good evening. To ME. Find out what that is."],
      ["7:03", "It is a maitre d'. I need one."],
      ["7:15", "Three forks. Used all three, to be polite."],
      ["7:20", "The napkin is a swan. Not wiping my hands on a swan. Writing on it."],
      ["7:40", "Ate a snail. Told it merci."],
      ["8:30", "Dessert was on fire. ON PURPOSE. The Nether crowd would love this."],
      ["9:00", "To do: candles. Swans. Somebody with an accent on his job."],
      ["9:01", "Keep the old stools. Those are my people."],
      ["9:05", "They want the swan back."],
    ]]],
];

/* Bums PD, with a section of their own. The police station in the game tells the same cases, so change both. */
const POLICE = [
    ["sally", "Sally the Secretary", "Knowing where the spare keys are.", "I'm not saying where.", "I wrote this one myself. It is very good."],
    ["charles", "Charles the Chief", "Blowing the whistle to see if it still works.", "It still works.", "I run the station. Charles runs out of coffee."],
    ["pierce", "Pierce the Patrol Officer", "One donut. Then a second donut, as backup.", "It was resisting.", "Never leaves a donut behind, or an officer. In that order."],
    ["paul", "Paul the Patrol Officer", "Keeping a receipt for the cabinet the receipts are in.", "I have a receipt for that.", "Our sign says we are hiring. There is no job. The sign was in the stationery budget."],
    ["pat", "Pat the Patrol Officer", "Carrying a clipboard with nothing on it.", "I brought a clipboard. There's nothing on it.", "I've checked. It's a very clean clipboard."],
    ["darryl", "Darryl the Detective", "Losing a magnifying glass for three weeks.", "I looked everywhere. With the magnifying glass.", "Case solved. He wants it on his badge."],
    ["evan", "Evan the Evidence Specialist", "Letting somebody eat the evidence.", "In my defense, it was a cake.", "We have no leads and one very full detective."],
    ["barry", "Barry the Bailiff", "Haunting the courthouse.", "ORDER!", "It isn't haunted. It's Barry, practicing. Also, people keep asking him for fries."],
];
const POLICE_LOG = ["The station log", [
  ["8:00", "Station open. Charles blew the whistle. It still works."],
  ["10:40", "Darryl lost his magnifying glass. He is looking into it. Without one, so it's slow."],
  ["11:30", "A chicken turned herself in. Would not say what for."],
  ["1:00", "Paul parked badly. Gave himself a ticket. Paid it. Kept the receipt."],
  ["4:00", "Barry practiced shouting ORDER. Somebody brought him fries."],
  ["6:00", "Closed. Left the back door open and a sandwich out, for Randy."],
]];
/* [address, title, whose face is on it, who told us, what happened, clues, how it ended, the stamp] */
const CASES = [
  ["donut", "The missing donut", "pierce", "Pierce.", "One donut left the box and never came back.", "Crumbs on the report. Sugar on the pen.", "Pierce looked into it for two days, then arrested himself. He let himself off with a warning.", "CRUMBS"],
  ["sunny-spot", "The sunny spot robbery", "cat-ginger", "Waffles, by staring.", "Somebody took the sunny spot at the Cat Cafe. It was still warm.", "Ginger. In the sunny spot.", "We questioned Ginger for an hour. Ginger was asleep for all of it. So was Paul.", "NAPPED"],
  ["cake", "The evidence cake", "evan", "Evan, with his mouth full.", "We had a cake in the evidence locker. Now we have a plate.", "Eight forks. There are eight of us.", "Nobody saw anything. Everybody would like the recipe.", "DELICIOUS"],
  ["rooster", "The rooster against Old McBums", "mcbums", "The rooster.", "Loud singing before sunrise. The rooster says that's his job.", "E-I-E-I-OH. We heard it from the station.", "They do a duet now. We get more complaints than before.", "LOUD"],
  ["hat", "The hat that bit the law book", "edward", "The law book. It's missing a corner.", "Edward's hat got hungry during a court case.", "Teeth marks. Very pointy ones.", "It ate the page about hats, so now there is no law about it.", "BITES"],
  ["sandwich", "Sally's sandwich", "randy", "Sally. Twice.", "A sandwich was on the desk. Then a raccoon was on the desk.", "Tiny wet hands on everything.", "Randy said sorry by bringing a sandwich. It was Charles's sandwich.", "AT LARGE"],
];

/* Everybody else, by where you find them: [address, title, color, one line, people]
   One person: [picture and address, name, known for, what they say, Sally's note, and maybe a notebook: [title, [[time, words], ...]]]
   Keep the addresses of people: buttons in the game open mcbums.net/lore#magnus and the like. */
const PLACES = [
  ["palace", "The Palace Hotel", "#d9a3ff", "Rooms: free. Keys: mostly there.", [
    ["marigold", "Marigold the Manager", "Running the front desk since before there was a floor.", "No sliding in the hallways.", "Everybody waits until she's not looking. She is always looking."],
    ["kaydence", "Kaydence, Keeper of the Keys", "Never losing a key. She has lost three.", "Is anybody here tall? I dropped one UP.", "One of the three was the penguin. That leaves two."],
    ["pip", "Pip the Penguin Porter", "Sliding down the hallway on his belly.", "Marigold can't see us, right? Wheeee!", "He ate a key once, by accident. He jingles."],
    ["pedro", "Pedro the Palace Protector", "Grabbing anybody who acts a fool and tossing them across the Palace.", "I am watching. I am ALWAYS watching.", "He is a warden. Wardens can't see. Nobody has the heart to tell him.", ["Pedro's logbook", [
      ["9:00", "Watching."],
      ["9:01", "ALWAYS watching."],
      ["9:20", "Guest dancing on the bar. Bob's rules say no. Mostly my rules. Carried guest to the dance floor."],
      ["9:24", "Same guest. Same bar. Dug a tunnel. Came up behind them. OH YEAH."],
      ["10:05", "Heard a hat. Terrible hat. Reported it."],
      ["11:30", "Bart has a very loud complaint."],
      ["11:31", "Bart has left the area. By air."],
      ["12:15", "Clocked out. Second job. Do not ask."],
      ["1:00", "Back. A bit singed. Do NOT ask."],
      ["3:00", "Palace empty. Nobody watching. Danced. A little."],
      ["3:04", "Sally, please do not put this page on the website."],
    ]]],
    ["evil-pedro", "Evil Pedro, Life Devourer", "Being the big baddie of Chromefall. Always saves himself for the last wave.", "Evil Pedro? Never met him. I hear he is very strong.", "Same height. Same frown. Same lunchbox. Pedro clocks out right before the last wave. I have said nothing."],
  ]],
  ["casino", "The casino bar", "#ff8f8f", "One pours. One carries the ice.", [
    ["bart", "Bart the Bartender", "Being thrown out of a complaint, then walking back like it was his idea.", "The floor and I had an understanding.", "He named a drink Barb's Last Word. She has had several more since."],
    ["ben", "Ben the Barback", "The ice, the glasses, and one jar of pickles. Always the jar.", "It's a good jar.", "Everybody gets offered a pickle. Nobody has ever seen the jar get emptier."],
  ]],
  ["fork", "Fork It All", "#ff9bc8", "The best food in town. Sit anywhere pink.", [
    ["hattie", "Hattie the Hostess", "Holding a door for four hours, then getting hired.", "I only came in for a hot cocoa.", "She still has not had the cocoa."],
    ["chester", "Chester the Chef", "The Great Soup Fire.", "The moustache is in charge of soup.", "People say soup can't burn. People weren't there."],
    ["sue", "Sue the Sous Chef", "One onion. Four cuts. No witnesses.", "Do you see how straight my face is?", "She knows something about Chester's moustache. I didn't push. She was holding the knife."],
    ["wade", "Wade the Waiter", "Slipping on a banana peel in a world with no bananas.", "I was only stepping on the white tiles.", "Reported to the Regional Manager, who is a loaf of bread. It is thinking about it."],
    ["betty", "Betty the Baker", "Three cheesecakes. Every single day.", "One for sad, one for happy, one for whoever says they don't want any.", "I said I didn't want any. I had two."],
    ["egbert", "Egbert the Egg Expert", "egg.", "egg.", "egg."],
  ]],
  ["shops", "Shops and magic", "#ffb35c", "Hats, flowers, wishes, sodas and left shoes.", [
    ["edward", "Edward the Enchanter", "Owning a hat that bites.", "Does a cursed hat count as a dangerous animal?", "Only while it's biting. I looked it up in the law book. Then it bit the law book."],
    ["fiona", "Fiona the Florist", "Selling Edward flowers that stay fresh forever.", "The flowers are fine. He's the one who hasn't come back.", "He has been outside the shop since Tuesday, practicing hello."],
    ["wizbum", "Wizbum the Genie", "Granting wishes much louder than requested.", "Sorry, I was napping in the spout.", "I wished for a lighter filing cabinet. It is on the ceiling now."],
    ["gubbins", "Gubbins the Goblin", "Coming in to report a theft, then remembering it was him.", "Nothing's rubbish. It's just waiting for the right weirdo.", "He sells left shoes. I have forty left mittens. We start a business on Monday."],
    ["drbum", "Dr Bum, the Soda Doctor", "Prescribing root beer for a broken arm, a broken fence and a Tuesday.", "All three are feeling better.", "I went in with a cough. I came out with a cherry on my head. The cough is gone."],
  ]],
  ["aquarium", "The Aquarium", "#54e5d0", "Six marine biologists. Two of their hats look back at you.", [
    ["morgan", "Morgan the Marine Biologist", "Staring at a very normal block for two weeks.", "It could be an octopus. They do that.", "It was a block. She says that is exactly what an octopus would want."],
    ["mario", "Mario the Marine Biologist", "Wearing a rain hat. Indoors. Smiling.", "You'll see.", "We saw."],
    ["marley", "Marley the Marine Biologist", "Walking out of work with an octopus.", "It's a hat.", "It blinked."],
    ["mason", "Mason the Marine Biologist", "Being eaten by a shark, slowly, from the top down.", "He's full. We're fine.", "The shark had no comment. The shark is also a hat. I think."],
    ["maurice", "Maurice the Marine Biologist", "Twenty years of very careful notes.", "Fish: still wet.", "Every page says the same thing. Nobody can prove he's wrong."],
    ["biologist", "Marine Biologist", "Not telling us a name.", "Marine Biologist.", "The other five all start with M. This one panicked at the name tag machine. I put down M."],
  ]],
  ["bigtop", "The Big Top", "#ffcb3a", "Six performers. One very small car. Say hi with /carnival.", [
    ["barnaby", "Barnaby the Big Top Buddy", "Announcing everything. Including lunch.", "Ladies, gentlebums and officers!", "I asked for a name. I got a drum roll."],
    ["jojo", "Jojo the Juggler", "Dropping what he juggles. Four times.", "Catch! Oh. Butterfingers.", "Red, gold, teal and purple. We have three of them. The fourth is still in the air."],
    ["polly", "Popcorn Polly", "Knowing everything that happened today, before it happened.", "Popcorn! Gossip! Both fresh!", "I told Polly one secret. By lunch I had heard it from the chief, the goblin and a duck."],
    ["mo", "Mighty Mo the Strongbum", "Lifting our police car. Pierce was in it.", "It says ten. It's ten marshmallows. Shh.", "We counted. There are eight. Mo looked at the floor for a while."],
    ["bonkers", "Bonkers the Bumbling Clown", "Taking a pie to the face, then asking for seconds.", "Mmm! Banana cream!", "There are no bananas here. Ask Wade. I have so many questions."],
    ["pickles", "Pickles the Prankster", "Trying every prank on Bonkers first.", "I did practice. On Bonkers.", "Named Pickles. Nobody knows why. I asked, and my chair made a noise."],
  ]],
  ["outside", "Out and about", "#8be04e", "By the campfire, at the playground, or in your trash can.", [
    ["juniper", "Juniper the Fire-Keeper", "Her hair is on fire.", "It's keeping the marshmallows warm.", "We sent somebody with a bucket. They stayed for three stories and a song."],
    ["finley", "Finley the Fortune Fox", "Tearing one treasure map into three.", "So it would be fair. And because I was chewing it.", "We took the map as evidence. He finished the evidence. Evan is having a hard year."],
    ["peter", "Peter the Parent", "Printing his own #1 DAD shirt.", "There was a vote. I voted.", "He keeps the crusts in the lunchbox. He says they are for later."],
    ["poppy", "Poppy the Parent", "Having eyes in the back of her head.", "I SAW that.", "Nobody had done anything yet. Then somebody did."],
    ["randy", "Randy the Raccoon", "Four arrests. Employee of the month twice.", "(chewing)", "His photo was here this morning. So was my sandwich."],
  ]],
];

/* Tales friends told in the game (/tales) and staff said yes to: [who it's about, the words]. Only from the game's own list
   (/bums admin tales), never with a player's name, and out again when its writer takes it back. */
const TALES = [
];

/* Bob, Barb and Old McBums for "Who's who in town" on /magic; on /lore they have sections of their own. What they say is from the game */
const STARS = [
    ["bob", "Bob the Bartender", "A rainbow drink, a bow tie, and a soft spot for Barb.", "Try my menu later. I mixed it myself."],
    ["barb", "Barb the Barista", "Ten cats, good coffee, and teasing Bob.", "Coffee first. Then this. Then coffee."],
    ["mcbums", "Old McBums", "Singing to his cows and his carrots.", "Howdy! The cows said I could go."],
];
