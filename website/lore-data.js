/* The words on https://mcbums.net/lore. One line per villager; change any of them here.
   [picture and link, name, what they're in for, what they say about it, Sally's note, the stamp]
   A drawer may end with a logbook: [title, [[time, what happened], ...]]. Pedro has one, and so does Bob.
   TALES are the ones friends told in the game (/tales) and staff said yes to: [who it's about, the words]. Only from the game's own list
   (/bums admin tales), never with a player's name, and out again when its writer takes it back.
   This repository is public: no players' names, no private stories, no surprises nobody has opened yet. */
const DRAWERS = [
  ['The Pickle People', '#8be04e', 'Two bars. One shaker. So many feelings.', [
    ['bob', 'Bob the Bartender', 'Being lovely without a permit.', "I'm free. The shaker's innocent.", "Barb called Bart's cocktail lovely. She called Bob lovely. Bart asks us to reopen this case every week.", 'LOVELY'],
    ['barb', 'Barb the Barista', 'Training cats to save Bob a seat.', 'Absolutely no idea who taught them that.', 'The cats signed a statement. It is one paw print and most of a cookie.', 'IN LOVE'],
    ['bart', 'Bart the Bartender', 'Being thrown out of a complaint, then walking back like it was his idea.', 'The floor and I had an understanding.', "He named a drink Barb's Last Word. She has had several more since.", 'DRAMATIC'],
    ['ben', 'Ben the Barback', 'Pickles. All of them.', 'I just wanted to see how long this would go on.', 'He confesses most mornings. Bart tells him to stop covering for Bob.', 'GUILTY'],
    ['magnus', "Magnus the Maitre d'", 'Making a whole room sit up straighter.', 'Ben carries the ice. I carry the room.', "The ad asked for one may true dee. Ben applied too. He thought it was a sandwich. Sit down at Bob's in town and ask Magnus for the whole story.", 'TALL'],
  ], ["Bob's notes from the fancy French restaurant", [
    ['7:00', 'Nobody in here is on fire. Strange place.'],
    ['7:02', 'Somebody in gloves said good evening. To ME. Find out what that is.'],
    ['7:03', "It is a maitre d'. I need one."],
    ['7:15', 'Three forks. Used all three, to be polite.'],
    ['7:20', 'The napkin is a swan. Not wiping my hands on a swan. Writing on it.'],
    ['7:40', 'Ate a snail. Told it merci.'],
    ['8:30', 'Dessert was on fire. ON PURPOSE. The Nether crowd would love this.'],
    ['9:00', 'To do: candles. Swans. Somebody with an accent on his job.'],
    ['9:01', 'Keep the old stools. Those are my people.'],
    ['9:05', 'They want the swan back.'],
  ]]],
  ['Bums PD', '#7dc0ff', 'Eight officers. One stapler. It is my stapler.', [
    ['sally', 'Sally the Secretary', 'Knowing where the spare keys are.', "I'm not saying where.", 'I wrote this file myself. It is very good.', 'PERFECT'],
    ['charles', 'Charles the Chief', 'Blowing the whistle to see if it still works.', 'It still works.', 'I run the station. Charles runs out of coffee.', 'LOUD'],
    ['pierce', 'Pierce the Patrol Officer', 'One donut. Then a second donut, as backup.', 'It was resisting.', 'Never leaves a donut behind, or an officer. In that order.', 'CRUMBS'],
    ['paul', 'Paul the Patrol Officer', 'Keeping a receipt for the cabinet the receipts are in.', 'I have a receipt for that.', 'Our sign says we are hiring. There is no job. The sign was in the stationery budget.', 'PAID'],
    ['pat', 'Pat the Patrol Officer', 'Carrying a clipboard with nothing on it.', "I brought a clipboard. There's nothing on it.", "I've checked. It's a very clean clipboard.", ''],
    ['darryl', 'Darryl the Detective', 'Losing a magnifying glass for three weeks.', 'I looked everywhere. With the magnifying glass.', 'Case solved. He wants it on his badge.', 'SO CLOSE'],
    ['evan', 'Evan the Evidence Specialist', 'Letting somebody eat the evidence.', 'In my defense, it was a cake.', 'We have no leads and one very full detective.', 'DELICIOUS'],
    ['barry', 'Barry the Bailiff', 'Haunting the courthouse.', 'ORDER!', "It isn't haunted. It's Barry, practicing. Also, people keep asking him for fries.", 'WITH FRIES'],
  ]],
  ['The Palace Hotel', '#d9a3ff', 'Rooms: free. Keys: mostly there.', [
    ['marigold', 'Marigold the Manager', 'Running the front desk since before there was a floor.', 'No sliding in the hallways.', "Everybody waits until she's not looking. She is always looking.", 'NO SLIDING'],
    ['kaydence', 'Kaydence, Keeper of the Keys', 'She has never lost a key. She has lost three.', 'Is anybody here tall? I dropped one UP.', 'A penguin has confessed to one of the three. That leaves two.', 'LOCKED'],
    ['pip', 'Pip the Penguin Porter', 'Sliding down the hallway on his belly.', "Marigold can't see us, right? Wheeee!", 'He ate a key once, by accident. He jingles.', 'WHEEEE'],
  ]],
  ['Pedro', '#ffe04a', 'One warden. Two jobs. Kind of the man.', [
    ['pedro', 'Pedro the Palace Protector', "Grabbing anybody who acts a fool and tossing them across the Palace.", 'I am watching. I am ALWAYS watching.', "He is a warden. Wardens can't see. Nobody has the heart to tell him.", 'OH YEAH!'],
    ['evil-pedro', 'Evil Pedro, Life Devourer', 'Being the big baddie of Chromefall. Always saves himself for the last wave.', 'Evil Pedro? Never met him. I hear he is very strong.', 'Same height. Same frown. Same lunchbox. Pedro clocks out right before the last wave. I have said nothing.', 'TWO JOBS'],
  ], ["Pedro's logbook", [
    ['9:00', 'Watching.'],
    ['9:01', 'ALWAYS watching.'],
    ['9:20', "Guest dancing on the bar. Bob's rules say no. Mostly my rules. Carried guest to the dance floor."],
    ['9:24', 'Same guest. Same bar. Dug a tunnel. Came up behind them. OH YEAH.'],
    ['10:05', 'Heard a hat. Terrible hat. Reported it.'],
    ['11:30', 'Bart has a very loud complaint.'],
    ['11:31', 'Bart has left the area. By air.'],
    ['12:15', 'Clocked out. Second job. Do not ask.'],
    ['1:00', 'Back. A bit singed. Do NOT ask.'],
    ['3:00', 'Palace empty. Nobody watching. Danced. A little.'],
    ['3:04', 'Sally, please do not put this page on the website.'],
  ]]],
  ['The Aquarium', '#54e5d0', 'Six marine biologists. Two of their hats look back at you.', [
    ['morgan', 'Morgan the Marine Biologist', 'Staring at a very normal block for two weeks.', 'It could be an octopus. They do that.', 'It was a block. She says that is exactly what an octopus would want.', 'DAMP'],
    ['mario', 'Mario the Marine Biologist', 'Wearing a rain hat. Indoors. Smiling.', "You'll see.", 'We saw.', 'SOGGY'],
    ['marley', 'Marley the Marine Biologist', 'Walking out of work with an octopus.', "It's a hat.", 'It blinked.', 'IT BLINKED'],
    ['mason', 'Mason the Marine Biologist', 'Being eaten by a shark, slowly, from the top down.', "He's full. We're fine.", 'The shark had no comment. The shark is also a hat. I think.', 'CHOMP'],
    ['maurice', 'Maurice the Marine Biologist', 'Twenty years of very careful notes.', 'Fish: still wet.', "Every page says the same thing. Nobody can prove he's wrong.", 'STILL WET'],
    ['biologist', 'Marine Biologist', 'Will not give us a name.', 'Marine Biologist.', 'The other five all start with M. This one panicked at the name tag machine. I put down M.', 'M?'],
  ]],
  ['Fork It All', '#ff9bc8', 'The best food in town. Sit anywhere pink.', [
    ['hattie', 'Hattie the Hostess', 'Holding a door for four hours, then getting hired.', 'I only came in for a hot cocoa.', 'She still has not had the cocoa.', 'HIRED'],
    ['chester', 'Chester the Chef', 'The Great Soup Fire.', 'The moustache is in charge of soup.', "People say soup can't burn. People weren't there.", 'CRISPY'],
    ['sue', 'Sue the Sous Chef', 'One onion. Four cuts. No witnesses.', 'Do you see how straight my face is?', "She knows something about Chester's moustache. I didn't push. She was holding the knife.", 'SHARP'],
    ['wade', 'Wade the Waiter', 'Slipping on a banana peel in a world with no bananas.', 'I was only stepping on the white tiles.', 'Reported to the Regional Manager, who is a loaf of bread. It is thinking about it.', 'WHOOPS'],
    ['betty', 'Betty the Baker', 'Three cheesecakes. Every single day.', "One for sad, one for happy, one for whoever says they don't want any.", "I said I didn't want any. I had two.", 'FLOURY'],
    ['egbert', 'Egbert the Egg Expert', 'egg.', 'egg.', 'egg.', 'egg.'],
  ]],
  ['The Big Top', '#ffcb3a', 'Six performers. One very small car. Say hi with /carnival.', [
    ['barnaby', 'Barnaby the Big Top Buddy', 'Announcing everything. Including lunch.', 'Ladies, gentlebums and officers!', 'I asked for a name. I got a drum roll.', 'TA-DAA!'],
    ['jojo', 'Jojo the Juggler', 'Dropping the evidence. Four times.', 'Catch! Oh. Butterfingers.', 'Red, gold, teal and purple. We have three of them. The fourth is still in the air.', 'OOPS'],
    ['polly', 'Popcorn Polly', 'Knowing everything that happened today, before it happened.', 'Popcorn! Gossip! Both fresh!', 'I told Polly one secret. By lunch I had heard it from the chief, the goblin and a duck.', 'PSST'],
    ['mo', 'Mighty Mo the Strongbum', 'Lifting our police car. Pierce was in it.', "It says ten. It's ten marshmallows. Shh.", 'We counted. There are eight. Mo looked at the floor for a while.', 'FLUFFY'],
    ['bonkers', 'Bonkers the Bumbling Clown', 'Taking a pie to the face, then asking for seconds.', 'Mmm! Banana cream!', "There are no bananas here. Ask Wade. I'm keeping this file open.", 'SPLAT'],
    ['pickles', 'Pickles the Prankster', 'Not the pickles. We checked twice.', 'I did practice. On Bonkers.', 'Named Pickles. Nothing to do with the pickles. The longest afternoon of my career.', 'NOT THOSE'],
  ]],
  ['Loose in town', '#ffb35c', 'We know where they are. That has never helped.', [
    ['gubbins', 'Gubbins the Goblin', 'He came in to report a theft. Then he remembered it was him.', "Nothing's rubbish. It's just waiting for the right weirdo.", 'He sells left shoes. I have forty left mittens. We start a business on Monday.', 'SOLD'],
    ['drbum', 'Dr Bum, the Soda Doctor', 'Prescribing root beer for a broken arm, a broken fence and a Tuesday.', 'All three are feeling better.', 'I went in with a cough. I came out with a cherry on my head. The cough is gone.', 'FIZZY'],
    ['wizbum', 'Wizbum the Genie', 'Granting wishes much louder than requested.', 'Sorry, I was napping in the spout.', 'I wished for a lighter filing cabinet. It is on the ceiling now.', 'GRANTED'],
    ['finley', 'Finley the Fortune Fox', 'Tearing one treasure map into three.', 'So it would be fair. And because I was chewing it.', 'We took the map as evidence. He finished the evidence. Evan is having a hard year.', 'CHEWED'],
    ['edward', 'Edward the Enchanter', 'Owning a hat that bites.', 'Does a cursed hat count as a dangerous animal?', "Only while it's biting. I looked it up in the law book. Then it bit the law book.", 'BITES'],
    ['fiona', 'Fiona the Florist', 'Selling Edward flowers that stay fresh forever.', "The flowers are fine. He's the one who hasn't come back.", "He has been outside the shop since Tuesday, practicing hello.", 'BLOOMING'],
    ['mcbums', 'Old McBums', 'Singing his own song at the chickens before sunrise.', "They're all in the pen. Mostly.", 'He had a cow that could moo in two languages. Both of them were moo.', 'E-I-E-I-OH'],
    ['juniper', 'Juniper the Fire-Keeper', 'Her hair is on fire.', "It's keeping the marshmallows warm.", 'We sent somebody with a bucket. They stayed for three stories and a song.', 'TOASTY'],
    ['peter', 'Peter the Parent', 'Printing his own #1 DAD shirt.', 'There was a vote. I voted.', 'He keeps the crusts in the lunchbox. He says they are for later.', '#1'],
    ['poppy', 'Poppy the Parent', 'Having eyes in the back of her head.', 'I SAW that.', 'Nobody had done anything yet. Then somebody did.', 'SHE SAW'],
    ['randy', 'Randy the Raccoon', 'Arrested four times. Employee of the month twice.', '(chewing)', 'His photo was here this morning. So was my sandwich.', 'AT LARGE'],
  ]],
];

/* The line-up at the top: [who, what they say, what we write down]. Ben did it. He has never hidden it. */
const SUSPECTS = [
  ['bart', "It's MY shaker! I'm the victim!", 'Not guilty. Just loud.'],
  ['bob', 'I polished it. Do you want a spoon with your cake?', 'Not guilty. Suspiciously polite.'],
  ['barb', "I've got cake and two forks. Neither of them is evidence.", 'Not guilty. The second fork is for Bob.'],
  ['magnus', 'Ben needs both hands for the pickle jar. I open it with eye contact.', 'Not guilty. But that was a very good hint.'],
  ['ben', 'It was me. I put in the pickles.', 'GUILTY! He was holding the jar the whole time.'],
];

const TALES = [
];
