<div align="center">

<img src="assets/banner.svg" width="100%" alt="Acyka telegram-starter: a bot that says when an episode is out" />

**A Telegram bot that finds anime and says when an episode is out.**

Three hundred lines of TypeScript to make your own from, on [yaebal](https://yaebal.mom) and the [Acyka API](https://acyka.dev).

[**acyka.dev**](https://acyka.dev) · [the API](https://acyka.dev/en/api) · [webhooks](https://acyka.dev/en/webhooks)

</div>

<p align="center"><img src="assets/chat.webp" width="900" alt="The bot in a chat: a card of an anime, what airs today, and an episode that has just come out" /></p>

## Start it

You need [Bun](https://bun.sh) and a token from [@BotFather](https://t.me/BotFather).

```bash
cp .env.example .env     # put the token in it
bun install
bun start
```

That is all: the catalogue answers with no keys. To share anime in any chat, turn the
inline mode on: `/setinline` in @BotFather.

| Somebody | The bot |
|---|---|
| sends a name | answers with a card and a button to follow it |
| `/today` | what airs today, and what is out already |
| `/following` | what this chat follows, with a button to stop |
| types `@yourbot frieren` in any chat | offers anime to send there |

It works in groups as well: it follows for the whole group and stays out of the talk.

## How it hears about episodes

**Without anything**, it looks at the week's schedule every five minutes. That is enough
for a bot on your own computer.

**With a webhook**, Acyka tells it the moment an episode can be watched. Make an
application in the [console](https://console.acyka.dev/new), add a webhook to
`https://your.address/acyka` with the event `episode.aired`, and put its secret in `.env`
as `ACYKA_WEBHOOK_SECRET`.

Either way an episode is said once, even if the bot was restarted in between.

## Where things are

| File | |
|---|---|
| [`src/bot.ts`](src/bot.ts) | what it answers |
| [`src/aired.ts`](src/aired.ts) | how it learns about an episode, and who it tells |
| [`src/store.ts`](src/store.ts) | who follows what, in one SQLite file |
| [`src/words.ts`](src/words.ts) | everything it says, in English and Russian |
| [`src/index.ts`](src/index.ts) | puts them together and starts |

`bun test` talks to the bot without Telegram and without Acyka.

## Put it on a server

```bash
docker build -t my-bot .
docker run -d --restart unless-stopped --env-file .env -v my-bot:/data my-bot
```

## Others like it

| | |
|---|---|
| [acyka-card](https://github.com/cykacloud/acyka-card) | What you are watching, on your README |
| [acyka-discord-starter](https://github.com/cykacloud/acyka-discord-starter) | A Discord bot, TypeScript |
| [acyka-web-starter](https://github.com/cykacloud/acyka-web-starter) | A page with no server, TypeScript |
| [acyka-terminal](https://github.com/cykacloud/acyka-terminal) | A command line, Python |
| [acyka-apple-login](https://github.com/cykacloud/acyka-apple-login) | Signing in on iPhone, iPad and Mac, Swift |
| [acyka-android-login](https://github.com/cykacloud/acyka-android-login) | Signing in on Android, Kotlin |
| [acyka-sdk](https://github.com/cykacloud/acyka-sdk) | The API itself in six languages |

MIT. Take it, rename it, and make it yours.
