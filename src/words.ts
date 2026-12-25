/** Everything the bot says, in the two languages it knows. */
const en = {
	hello: 'I find anime and say when an episode is out.\n\n/today what airs today\n/following what this chat follows\n\nSend me a name, or type mine in any chat to share an anime there.',
	today: 'Airing today',
	quiet: 'Nothing airs today.',
	out: 'out',
	nothing: 'Nothing found. Try another spelling.',
	episodes: (n: number | null) => (n ? `${n} ep.` : 'still airing'),
	open: 'Open on Acyka',
	watch: 'Watch',
	follow: 'Tell me about episodes',
	unfollow: 'Stop telling me',
	followed: 'This chat will hear about new episodes.',
	unfollowed: 'This chat will not hear about it any more.',
	following: 'This chat follows',
	empty: 'This chat follows nothing yet. Send me a name and press the button under it.',
	aired: (n: number) => `Episode ${n} is out`,
	broken: 'Acyka did not answer. Try again in a minute.'
};
const ru: typeof en = {
	hello: 'Я нахожу аниме и пишу, когда выходит серия.\n\n/today что выходит сегодня\n/following за чем следит этот чат\n\nПришли мне название или набери мой ник в любом чате, чтобы поделиться аниме.',
	today: 'Сегодня выходит',
	quiet: 'Сегодня ничего не выходит.',
	out: 'вышла',
	nothing: 'Ничего не нашлось. Попробуй написать иначе.',
	episodes: (n) => (n ? `${n} эп.` : 'ещё выходит'),
	open: 'Открыть на Acyka',
	watch: 'Смотреть',
	follow: 'Писать о сериях',
	unfollow: 'Больше не писать',
	followed: 'Напишу сюда, когда выйдет новая серия.',
	unfollowed: 'Больше не буду писать об этом сюда.',
	following: 'Этот чат следит за',
	empty: 'Этот чат пока ни за чем не следит. Пришли название и нажми кнопку под ним.',
	aired: (n) => `Вышла серия ${n}`,
	broken: 'Acyka не ответила. Попробуй через минуту.'
};

export type Lang = 'EN' | 'RU';
export const langOf = (code?: string): Lang => (/^(ru|uk|be|kk|uz)/.test(code ?? '') ? 'RU' : 'EN');
export const wordsFor = (lang: Lang) => (lang === 'RU' ? ru : en);
