export type User = { id: string; email: string; username: string; avatar: string; created: number };
export const AVATARS = ['ring', 'pine', 'bird', 'moon', 'lantern', 'mountain', 'cup', 'key'] as const;
/** Shared by the forms and the server, so both give the same answer. */
export const valid = {
  email: (v: string) => (/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length < 255 ? '' : 'Enter an email address, like name@example.com.'),
  username: (v: string) => (/^[\p{L}\p{N}_-]{3,20}$/u.test(v) ? '' : 'Use 3 to 20 letters, numbers, dashes or underscores.'),
  password: (v: string) => (v.length < 8 ? 'Use at least 8 characters.' : v.length > 200 ? 'That is too long.' : ''),
};
