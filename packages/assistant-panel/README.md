# The chat panel, for any React app

It shows the conversation, streams the answers and draws the A2UI cards of the app. It knows nothing about the app it is in. A lint rule keeps it that way.

```tsx
<QueryClientProvider client={queryClient}>
  <AssistantPanel app={library} />
</QueryClientProvider>
```

## What the app hands over

| Part                          | What it is                                                  |
| ----------------------------- | ----------------------------------------------------------- |
| `request`                     | Calls the API of the app, with the login of the user        |
| `Greeting`                    | The first line, such as "Good morning, Asha."               |
| `introduction`, `suggestions` | The welcome text, and questions to click on                 |
| `hint`, `placeholder`         | The texts at the question field                             |
| `links`, `Link`               | Paths that become a link, and how a link works in this app  |
| `queriesToRefresh`            | What is loaded again after every answer                     |
| `Cards`                       | Draws the cards. Load it with `lazy`, because A2UI is large |

`Cards` gives its catalog to `A2uiSurfaces`. A card that closes after use goes inside `UsableCard`. Both come from `@dermacare/assistant-panel/cards`.

`apps/web/src/features/clinic-assistant` is the one of DermaCare.

## What the API needs

| Path                                                | What it does                 |
| --------------------------------------------------- | ---------------------------- |
| `GET /conversations`, `POST /conversations`         | The conversations, and a new |
| `GET /conversations/:id/messages`                   | What was said so far         |
| `POST /chat/:id/messages`, `POST /chat/:id/actions` | Streams an answer            |

`@dermacare/assistant` writes the answers.

## Colors

The panel takes these CSS variables from the page: `--ground`, `--surface`, `--line`, `--line-strong`, `--text`, `--text-quiet`, `--main`, `--main-dark` and `--danger`. The font is the one of the page.
