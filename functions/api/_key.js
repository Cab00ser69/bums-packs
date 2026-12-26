// The game server signs everything it tells the website. This is the public half of its key: it can check a signature, not make one.
// The private half never leaves the game server. A new key: `/magic admin key new` in the server's console, then put what it says here.
// Empty means nobody can sign in.
export const GAME_KEY = "MCowBQYDK2VwAyEAfG2MYEeZbF9IoNF515IoSLfx+GOxxa65SwFFeniMMhY=";
