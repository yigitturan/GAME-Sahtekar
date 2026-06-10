// Oyuncuların giriş ekranında seçebileceği emoji karakterler.
export const AVATARS = [
  "🦊", "🐼", "🐧", "🦁", "🐸", "🐙", "🦄", "🐯",
  "🐨", "🦉", "🐵", "🐶", "🐱", "🐺", "🐮", "🐷",
  "🐔", "🦅", "🐢", "🐬", "🦖", "👻", "🤖", "👽",
  "🎃", "🦝", "🐝", "🦋", "🐳", "🦈", "🦩", "🐲",
];

// Avatar atanmamışsa varsayılan.
export const DEFAULT_AVATAR = "🙂";

export function randomAvatar() {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)];
}
