import { Database } from 'bun:sqlite';

/** Who follows what, and which episodes have been said already. One file beside the bot. */
export function openStore(file = 'bot.sqlite') {
	const db = new Database(file, { create: true, strict: true });
	db.exec(`
		PRAGMA journal_mode = WAL;
		CREATE TABLE IF NOT EXISTS follows (chat INTEGER, anime INTEGER, name TEXT NOT NULL, PRIMARY KEY (chat, anime)) WITHOUT ROWID;
		CREATE INDEX IF NOT EXISTS follows_by_anime ON follows (anime);
		CREATE TABLE IF NOT EXISTS said (anime INTEGER, episode INTEGER, PRIMARY KEY (anime, episode)) WITHOUT ROWID;
	`);
	const q = {
		follow: db.query('INSERT INTO follows VALUES ($chat, $anime, $name) ON CONFLICT DO UPDATE SET name = $name'),
		unfollow: db.query('DELETE FROM follows WHERE chat = $chat AND anime = $anime'),
		followed: db.query<{ anime: number; name: string }, { chat: number }>('SELECT anime, name FROM follows WHERE chat = $chat ORDER BY name'),
		followers: db.query<{ chat: number }, { anime: number }>('SELECT chat FROM follows WHERE anime = $anime'),
		follows: db.query<unknown, { chat: number; anime: number }>('SELECT 1 FROM follows WHERE chat = $chat AND anime = $anime'),
		forget: db.query('DELETE FROM follows WHERE chat = $chat'),
		say: db.query('INSERT OR IGNORE INTO said VALUES ($anime, $episode)'),
		quiet: db.query<unknown, []>('SELECT 1 FROM said LIMIT 1')
	};
	return {
		follow: (chat: number, anime: number, name: string) => void q.follow.run({ chat, anime, name }),
		unfollow: (chat: number, anime: number) => void q.unfollow.run({ chat, anime }),
		follows: (chat: number, anime: number) => q.follows.get({ chat, anime }) !== null,
		followed: (chat: number) => q.followed.all({ chat }),
		followers: (anime: number) => q.followers.all({ anime }).map((row) => row.chat),
		/** The bot was thrown out of a chat. */
		forget: (chat: number) => void q.forget.run({ chat }),
		/** `true` the first time an episode is said, and never again. */
		first: (anime: number, episode: number) => q.say.run({ anime, episode }).changes > 0,
		/** Nothing has been said yet: this is the first start. */
		get fresh() {
			return q.quiet.get() === null;
		}
	};
}
export type Store = ReturnType<typeof openStore>;
