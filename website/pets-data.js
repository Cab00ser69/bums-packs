/* Everybody's pets on https://mcbums.net/pets. This is the only file to change.

   ADD A PET: copy a { name: ... } line inside its person's pets and change the words.
   ADD A PERSON: copy a whole block, from { person: to the ], }, under it. No pets yet? pets: []
   PHOTO: put it in website/pets/ as a square of about 800 by 800, and write its file name here.
          No photo yet? Leave it out and a paw print keeps the spot.
          Save it without its location first: phone photos often carry the home address inside.

   RAINBOW BRIDGE BUDDY: rainbowBridge: true, and wears: 'halo', 'wings' or 'both'. The owner picks.
          They stay in the same block as the family's other pets.
          No date, unless the owner asks for one. Then add   date: 'their words, as they want them'

   This repository and the page are public: only names, photos and words the owner said yes to. */

/* Where "Ask for an edit" goes. Waiting for Cab to pick the Discord link. */
const DISCORD = '';

const FAMILIES = [
  { person: 'Sample Sam', sample: true, pets: [
    { name: 'Biscuit', kind: 'Dog', photo: 'sample-dog.webp', line: 'Believes every knock at the door is for him.', rainbowBridge: false },
    { name: 'Marshmallow', kind: 'Bunny', photo: 'sample-bun.webp', line: 'Ran the whole house from under the couch.', rainbowBridge: true, wears: 'both' },
    { name: 'Professor Ribbit', kind: 'Frog', photo: 'sample-frog.webp', line: 'Has never once been in a hurry.', rainbowBridge: false },
  ] },
  { person: 'Sample Sky', sample: true, pets: [
    { name: 'Pebble', kind: 'Hedgehog', photo: 'sample-hog.webp', line: 'Small, round, and always up for a midnight snack.', rainbowBridge: true, wears: 'halo' },
  ] },
  { person: 'Sample Sunny', sample: true, pets: [
    { name: 'Henrietta', kind: 'Chicken', photo: 'sample-hen.webp', line: 'Followed everybody to the mailbox and back.', rainbowBridge: true, wears: 'wings' },
    { name: 'Mittens', kind: 'Cat', photo: 'sample-cat.webp', line: 'Sits on the keyboard to help.', rainbowBridge: false },
  ] },
  { person: 'Sample Scout', sample: true, pets: [
    { name: 'Dot', kind: 'Ladybug', line: 'Hard to get a good photo of. Still working on it.', rainbowBridge: false },
  ] },
  { person: 'Sample Sage', sample: true, pets: [] },
];
