// Every character on this site spells out one of these. Edit them as you like.
const LOVE_NOTES = [
  "I love you Laura", "I love you more", "I love my bb", "I'm so lucky", "you are my favorite",
  "Laura my love", "you make me so happy", "I love you to the moon", "my bb forever", "so lucky to have you",
  "you are my universe", "I adore you Laura", "forever yours", "you're my home", "I love you so much more",
];
const LOVE = LOVE_NOTES.join(" ♥ ") + " ♥ ";
const loveAt = (col, row) => LOVE[(((col + row * 23) % LOVE.length) + LOVE.length) % LOVE.length];
