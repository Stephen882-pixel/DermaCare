# The assistant, for any app

The chat loop, the tools, the A2UI cards and their checks. It knows nothing about the app it works in. A lint rule keeps it that way.

An app hands over three things:

```ts
const assistant = createAssistant({
  connector, // what the assistant can do here
  store, // where the conversations are saved
  model, // the key, the address and the name of the model
})
```

## The connector

| Part                | What it is                                                         |
| ------------------- | ------------------------------------------------------------------ |
| `tools`             | What the assistant can look up and do. Made with `defineTool`      |
| `writeInstructions` | How it should behave. Written again for every question             |
| `cards.catalog`     | The A2UI components that exist                                     |
| `cards.usedOnce`    | The cards that close after use                                     |
| `cards.ids`         | The ids that a card may only show when a tool returned them        |
| `cards.data`        | What the model may read from an open card. `defineCardData`        |
| `actions`           | What a click means. `defineAction`                                 |
| `aroundTools`       | Optional: something to do around every tool, such as writing a log |

`apps/api/src/modules/assistant/clinic-connector.ts` is the one of DermaCare. `tests/create-assistant.test.ts` has a tiny one for a library.

## Using it

```ts
const question = assistant.readMessage(req.body)
for await (const event of assistant.answer(userId, conversationId, question, signal)) send(event)
```

`readMessage` and `readAction` check what the browser sent. `testing/fake-deepseek.ts` answers instead of the real model in tests.

The chat panel of the website is still in `apps/web/src/features/assistant`.
