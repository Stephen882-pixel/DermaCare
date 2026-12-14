# A2UI notes

What A2UI is, how we use it, and what we found out by trying it. It grows with every pull request.

Version: A2UI protocol 1.0, `@a2ui/web_core` 0.18.0, `@a2ui/agent` 0.4.0, `@a2ui/react` 0.17.1.

## The idea

A model normally answers with text. With A2UI (Agent-to-User Interface) it can also answer with a piece of interface.

The model never writes HTML, CSS or JavaScript. It names a component from a list that we wrote, and our app draws it with our own React code. So the card looks like the rest of the app, and the model cannot run anything in the browser.

## The words

| Word       | Meaning                                                            | In DermaCare           |
| ---------- | ------------------------------------------------------------------ | ---------------------- |
| Agent      | The side that decides what to show                                 | Our API, with DeepSeek |
| Renderer   | The side that draws it                                             | Our website            |
| Catalog    | The components the model may use. A contract between the two sides | `packages/catalog`     |
| Component  | One entry of the catalog, with a name and its properties           | `ChangePlan`           |
| Surface    | One area on the screen that the agent fills                        | One card in the chat   |
| Data model | The values of a surface. Components can read and change them       | The details in a form  |
| Action     | What a button sends back to the agent                              | A click on a free time |

## What travels

A card is a message in JSON. This one shows plan 43:

```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "card",
    "catalogId": "https://dermacare.example/catalogs/clinic/v1",
    "components": [{ "id": "root", "component": "ChangePlan", "planId": 43 }]
  }
}
```

- The components are a flat list. A component that contains others names their ids. A model can write that piece by piece, and the screen can fill in while it writes.
- One component has the id `root`. Drawing starts there.
- `catalogId` is only a name. It looks like an address, but nothing is downloaded from it.

There are three more messages: `updateComponents` changes the components, `updateDataModel` changes the values, and `deleteSurface` takes the surface away.

## What the model writes

Models make mistakes in long JSON, and every word costs time. So the model writes a short form called Express, and the official server package turns it into the JSON above:

```
<a2ui>
surface("card")
root = ChangePlan(43)
</a2ui>
```

The same package writes the part of the prompt that explains Express and our components. It makes that part from the catalog.

## Our choices

**Cards carry ids, not copies.** `ChangePlan` gets a `planId` and nothing else. The card loads the patients and the times from our API. The model cannot get a time or an amount wrong, because it never writes one. A card that is opened again next week shows how the plan is then.

**The button of a plan does not go through the model.** It calls our API directly, as on the plan page. The model decides which card to show. It does not decide what happens.

**One catalog, defined once.** The API teaches it to the model and checks cards against it. The website draws it.

**Our own catalog, not the basic one.** A2UI comes with a basic catalog of 18 components such as `Text`, `Row` and `Image`. We add one of those when a card needs it, and never the ones that load something from outside, such as `Image`.

## How the API makes a card

The code is in `packages/assistant/src`, in `cards.ts` and `create-assistant.ts`. It works for any app: `clinic-connector.ts` in the API hands over what belongs to the clinic.

1. **Teach.** `A2uiGenerator` reads the catalog and writes the part of the prompt about Express and our components (`promptSnippet`). We add it to our own instructions, which say _when_ to use a card.
2. **Read.** The answer of the model arrives in small pieces. `openStream` separates them: normal text goes on to the chat, and a block between `<a2ui>` and `</a2ui>` becomes A2UI messages. The user never sees the block itself.
3. **Check.** The package refuses components and properties that are not in the catalog. Then we check the id ourselves, see below.
4. **Send and save.** The website gets the messages while the answer is written. They are saved with the answer, so the card is there when the chat is opened again. The model sees its own block again in the next question, so it knows what it showed.

### An id has to come from a tool

A2UI checks that `planId` is a number. It cannot know whether it is the _right_ number. When we asked for a laser course, the model had only the number of a course plan, 1. It showed `ChangePlan(1)`: a real plan, for other patients.

So a card is only shown when a tool returned that id in this conversation. Checking that the plan exists would not have been enough.

### When a card is wrong

1. The user does not see it. We hold a card back until the whole block is read and checked.
2. The model gets the error message and one chance to write the card again. The text of the answer stays on the screen.
3. The wrong card is not saved, so the model does not see its own mistake again and copy it.
4. If the second card is wrong too, a link to the plan page appears instead. So there is always a way to the plan.

Holding a card back has a price. A2UI can draw a large card piece by piece while the model writes it, and we give that up. Our cards are one line, so there is nothing to wait for.

We tested this by damaging every card of the real DeepSeek on purpose, in five ways. With our first error message the model corrected the mistake, but sometimes forgot the `<a2ui>` tags, or wrote `update=true` for a card that was not there. After we said both things in the message, 1 of 42 corrections still had one of these mistakes.

## How a click reaches the model

The buttons of a plan call our API directly, because nothing is left to decide. Choosing a free time is different: what happens next depends on the conversation. So that click goes to the assistant. In A2UI this is an **action**:

```json
{
  "version": "1.0",
  "action": {
    "name": "choose_time",
    "surfaceId": "times",
    "sourceComponentId": "root",
    "timestamp": "2026-12-13T10:30:00Z",
    "context": {
      "searchId": 7,
      "practitionerId": 1,
      "startsAt": "2026-12-17T07:00:00.000Z"
    }
  }
}
```

The website sends it to `POST /api/chat/:id/actions`. The whole way is a circle:

1. The model writes `SlotPicker(7)`. It chose the search, but it does not list the times.
2. The card loads search 7 from our API and draws the times that are free now.
3. A click calls `dispatchAction` in `clinic-cards.tsx`. The surface adds its own id and the time, and `use-chat.ts` sends the action.
4. The API checks it and lets the model continue. The answer arrives like any other answer.

On the API, the code is in `actions/index.ts`. It does this:

1. **Check the form.** Only actions that we know are accepted. This is Zod 4, because the message comes from a browser.
2. **Check that it is true.** The API repeats the search. A time that was taken in the meantime, or was never offered, is refused, and the model is not asked.
3. **Write the message.** The API writes one sentence for the user and one for the model, from its own data. A2UI also allows the browser to send a `userMessage`. We ignore it, because then a browser could write anything to the model.
4. **Go on as with any question.** The model knows the conversation. When the patient is known, it books. When not, it asks.

A search is saved in `slot_searches`, because a card carries ids and not copies.

On the website we do use the `userMessage`: it is the text in the chat until the answer is saved. So the same sentence can be useful on one side and not to be trusted on the other.

**Who defines the action?** In the basic catalog, the model writes the action of a `Button`, with its name and context. In `SlotPicker` our own code does. The model cannot change what a click sends, and it has less to write.

## A card that only shows something

`BillCard` has a `billId` and shows the items, the payments and what is left. It needs no action and no data model, so it is the simplest kind of card. `PatientCard` is the second one. They still taught us a few things.

**The text is from then, the card is from now.** The assistant writes "KES 4,500 is left" above the card. After the payment the card shows KES 0, because it loads the bill from our API and follows every change. The sentence stays as it was. So the model writes one short sentence, and the details belong on the card.

**An id can be deep inside a result.** A plan is the result of its own tool, but a bill is often one line in the details of a patient. Our check only looked at the top of each result, and refused a correct card. `card-ids.ts` now looks everywhere.

**Not every answer needs a card.** `PatientCard` is for a patient as a whole: "Tell me about Daniel". For one fact, such as the phone number, the model answers in text. A card would make the user search for what they asked. We wrote this in the instructions, because it is better when it happens, but nothing breaks when it does not.

**A card is not a page.** `PatientCard` shows the first three bookings and says how many more there are. It has a link to the page of the patient, where everything is. The notes of the front desk are not on the card, because the model only reads them when the user asks for them.

When there are several bills, the model writes a list and no card. A card for each bill would fill the whole chat.

## A card without an id

There is only one waiting room, so `WaitingRoom()` has no properties at all. The model decides _that_ the card is shown, and nothing else. That makes it the safest card we have: there is no wrong id, so there is nothing to check.

It also means that the card always shows **now**. In a chat from yesterday it shows who is waiting today. That is right for a waiting room. For a question such as "Who was waiting yesterday?" the model has to answer without the card.

**The card is as good as our page, the text only as good as our tool.** The card was right from the start. The sentence above it was not. The last card, `WeekChart`, had the same problem once:

| What the model wrote                      | What was missing in the tool                         | Now                             |
| ----------------------------------------- | ---------------------------------------------------- | ------------------------------- |
| "32 minutes, since 22:00"                 | The time of arrival. 22:00 was the time of the visit | `arrivedAt`                     |
| "They have no new booking yet"            | Anything about new bookings. Both people had one     | `didNotArriveAndNotBookedAgain` |
| "Three are waiting", when there were four | The number. The model counted the list itself        | `found`                         |

A model fills a gap with the nearest value it has. So look at what people will ask, and give every one of those values in the result of the tool.

**A chat is narrow.** On the Today page the waiting room is a wide table, in the chat it has about 350 pixels, on the same screen. A media query only knows the width of the window. `waiting-room.css` uses a container query, which looks at the width of the card itself. So one component works in both places.

## A chart without numbers

For "How was last week?" the model writes `WeekChart("2026-11-30")`. That is only the Monday. It could also write all the numbers into the card, and many examples of generated charts do that. We do not, for three reasons:

- **They would not be checked.** A wrong bar looks as convincing as a right one. A2UI can check that 8 is a number, but not that it is the number of Monday.
- **They cost time.** Every number is written word by word. One date is there at once.
- **They get old.** The card adds up the week again when it is opened.

Numbers in the card only make sense when no API has them, for example when the model worked something out itself.

**An id does not have to be a number.** `get_overview` returns `week` only when it added up one whole week, Monday to Sunday. So the check for ids also works here: the chart is always about a week that the model has read, and the text and the chart are about the same days.

**One card, one subject.** For "Compare this week with last week" the model first wrote a good comparison, and then showed the chart of one week. That is only half of the answer. The catalog now says when the card does _not_ fit, and the comparison is in text. A card for two weeks would be a component of its own.

## When a card closes

An old card is a risk: a click on yesterday's free times could book a second appointment. A2UI has no rule for this, because it does not know our chat. Ours is: **only the newest of these cards can be used, and only until it was used.** After that it shows one line instead of buttons.

A card was used when:

- the user clicked on it, so an action came in, or
- the assistant did the same thing itself, for example after "10:30 please". A tool says so with `closesCards`.

Both are saved as `closes_cards` in `chat_events`. The API works out which card is open (`isOpen` on a message), so it is the same after reloading the page. While the assistant is answering, the card is visible but cannot be clicked (`inert`), because the answer may replace it.

This rule is only for cards that continue the conversation: `cardsToUseOnce` in the catalog names `SlotPicker`, `PatientForm` and `MessageDraft`. The buttons of a plan call our API, which knows whether a plan was carried out already. A card that only shows something, such as `BillCard`, never closes a form. So the user can ask about a bill with a half filled form, and go on with it afterwards.

We first closed a card as soon as the user wrote anything. That was too early: whoever asked "what does it cost?" lost the form. We told the model to show the card again, and it did so about half of the time. **When something must always happen, it belongs in the code and not in the prompt.**

## How a form gets its data

A surface has two parts: the components, and the **data model**, which holds the values. A component points at a value with a path. This is **data binding**. When the user says "New patient Grace Wambui, she pays with SHA", the model writes:

```
surface("patient")
$/patient = {name: "Grace Wambui", payer: "sha"}
root = PatientForm($/patient)
```

It becomes this message:

```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "patient",
    "catalogId": "https://dermacare.example/catalogs/clinic/v1",
    "components": [
      { "id": "root", "component": "PatientForm", "patient": { "@path": "/patient" } }
    ],
    "dataModel": { "patient": { "name": "Grace Wambui", "payer": "sha" } }
  }
}
```

- **Why not write the values in the component?** For showing them once, that would be enough. But a form changes. With a binding, the assistant can change a value without writing the form again, and the form can write back what the user typed. The next section is about that second half.
- **This card does not carry an id.** The patient does not exist yet, so there is nothing to look up. The user sees every value before it is saved.
- **The button saves, not the model.** The form calls `POST /api/patients`, the same as on the Patients page, with the same checks. Then it sends the action `patient_registered` with the new id, so the assistant can go on, for example with a booking. The assistant had a tool to register patients itself. We took it away, because the button is a clearer yes than a sentence in a chat.

Three things can go wrong, and A2UI reports none of them clearly:

| What the model writes                      | What happens                                            | What we do                                                        |
| ------------------------------------------ | ------------------------------------------------------- | ----------------------------------------------------------------- |
| `patient = {...}`, without `$/`            | The data is dropped, and the form is empty              | `find-missing-data.ts` refuses a card that points at missing data |
| The data before `surface(...)`             | The data goes to another surface: "Surface not found"   | An example in the instructions of the catalog                     |
| `payer: "SHA"`, or a name that is a number | It passes. A2UI checks the path, not the data behind it | `read-known-patient.ts` leaves such a field empty                 |

The part of the prompt that A2UI writes explains how to read data, but not how to write it. So the example is needed. Without it, the first form we tried was empty.

## How the assistant sees what was typed

The user types a date of birth in the form, and then writes "they pay with SHA" in the chat. The assistant answers with a new form. Without the date, the user has to type it again. So the assistant has to know what is in the form. This takes three steps:

1. **Write back.** A binding works in both directions. For the property `patient`, A2UI makes a function `setPatient`. The form calls it on every change, and the data model in the browser has the new values. Nothing is sent yet.
2. **Send along.** When a surface has `sendDataModel: true`, its data goes with the next message to the agent. `getRendererDataModel` collects it:

```json
{
  "text": "They pay with SHA",
  "a2uiRendererDataModel": {
    "version": "1.0",
    "surfaces": {
      "patient": { "patient": { "name": "Otis Barasa", "dateOfBirth": "1990-04-02" } }
    }
  }
}
```

3. **Tell the model.** The API checks the data with Zod 4 and adds one line to the message: `The open PatientForm has: {...}`. The chat only shows what the user wrote.

Choices we made here:

- **Our code sets `sendDataModel`, not the model.** The model could write it in `surface(...)`, but it must never be forgotten. `cards.ts` sets it for every card with a binding.
- **Only the open card sends its data.** A2UI says that every message carries the data. We do not send it with an action, because the action says everything already, and not for a closed card.
- **A value that makes no sense yet is left out.** A form is often half filled in. A strict check, as for saving a patient, would refuse the question.
- **A new form, not a changed one.** A2UI can also change the form that is on the screen, with `updateDataModel`. For that, all answers would have to share one processor, see below.

**Think about privacy before you copy this.** What someone types in a form now goes to the company that runs the model, with the next question, also when they never pressed the button. Here all patients are invented. With real ones, decide first which fields the model needs, and leave out the others in `actions/card-data.ts`.

## A text that two people write

For "Tell everyone who waits for Dr. Kamau that she is late" the model writes a message, and the user can change it before it is sent:

```
surface("message")
$/text = "DermaCare: Dr. Kamau is running about 20 minutes late today."
root = MessageDraft([12, 15], $/text)
```

The card has both kinds of properties, and the difference is important:

- **`bookingIds` are ids.** They say who gets the message. Our API finds the names and the phone numbers, and every id must come from a tool. The user cannot change them, and the model cannot invent them.
- **`text` is a binding.** It is the part that both can change. The model writes the first version, the user changes it, and "make it shorter" starts from the changed version.

**No new tool.** We had planned a tool `plan_messages`. It was not needed: the model already finds bookings, and it writes the text into the card. The button sends it through our API. The fewer tools, the easier the choice for the model.

**The last word is for the data, not for the instructions.** When the user had added "bring your SHA card", the model forgot it in the next version: 2 of 2 times, and 1 of 4 times with a better rule in the instructions. Then we put the rule next to the text itself, in `actions/card-data.ts`: "It now says: ... A new text has to keep everything it asks for." After that it was right 10 of 10 times. A rule works best close to what it is about.

**What a message must not say** is in the instructions: no treatment, no health problem, no amount of money, and no name when it goes to several patients. Other people may read a phone. This is a rule for the model only, so it can fail. That is why a person always sees the text first.

## A button that must work only once

`PaymentRequest` asks a patient for money. It looks like `MessageDraft`: the assistant prepares something, and the user presses a button. But it is built in another way:

|                            | `MessageDraft`                 | `PaymentRequest`                              |
| -------------------------- | ------------------------------ | --------------------------------------------- |
| What the card carries      | The text itself                | Only `paymentRequestId`                       |
| Where the content is saved | In the card                    | In our database                               |
| Who decides it is used up  | The chat, with `isOpen`        | The database, in the same step as the payment |
| Pressed twice              | Two messages in the worst case | One payment, always                           |

The difference is what happens when something goes wrong. Imagine the connection breaks right after the click. The user does not know whether it worked, and presses again. A second message is a small mistake. A second payment is not. So the request is a row in the database. The API locks the bill, checks that the request is still open, takes the payment, and marks the request as paid, all in one transaction.

A request is also refused when it is out of date: when there is a newer one for the same bill, or when the patient paid something in the meantime.

**The question to ask for every button: what if it is pressed twice?** If the answer is bad, the card carries an id, and the database decides.

**One at a time.** For "Ask everyone to pay" the assistant first prepared seven requests, and could show one card. Now the tool refuses a second one in the same answer (`onceFor`), and the assistant says who is next.

In this demo the money is there at once. Real M-Pesa answers later, after the patient typed their PIN. Then a request needs one more status, "sent and waiting", and the card shows it.

## One card for two kinds of plans

"Move Peter to Thursday at 10:00" makes a plan, as when a doctor is sick: the old time, the new time, the message, and a button that carries it out. So it uses the same `ChangePlan` card. Only the sentence at the top is different. The catalog did not get a new component, and the model only had to learn when to use the one it knew.

**A safe step needs fewer questions.** At first the assistant asked "Which booking?" whenever a patient had more than one. But a plan changes nothing. So now it takes the next booking and says which one. The user sees it on the card, and presses the button or not. A question is only worth it before something that cannot be taken back.

**Two cards after each other.** When the new time is open, the assistant first shows `SlotPicker`, and after the click `ChangePlan`. The click says which booking is moved (`movedBookingId` in the search), so the model does not have to remember it.

## How the website draws a card

`packages/assistant-panel/src/a2ui-surfaces.tsx` works for any app, and `apps/web/src/features/clinic-assistant/clinic-cards.tsx` has the views of the clinic. There are three steps:

1. **Connect each component to a view.** `createComponentImplementation` takes the definition from our catalog and a React component. `ChangePlan` is drawn by `PlanDetails`, the same code as the plan page. When the catalog gets a component without a view, TypeScript reports an error.
2. **Give the messages to a `MessageProcessor`.** It checks them and keeps the surfaces.
3. **Draw each surface with `A2uiSurface`.** It finds the component with the id `root` and draws the view for it.

Choices we made here:

- **Each answer has its own processor.** The model likes to call every surface `main`. Two surfaces with the same id in one processor are an error. The price is that a later answer cannot change an earlier card.
- **A bad card never breaks the chat.** The processor reports the mistake instead of throwing it, and an error boundary catches the rest.
- **The A2UI code loads with the first card.** It is 125 kB, as much as the whole rest of the website, and most visits do not need it.

## How to add a component

The second component, `CoursePlan`, took these steps:

1. Define it in `packages/catalog`, with one property and a description for the model.
2. Add it to `clinicComponents`, and say in the instructions of the catalog when to use it.
3. Run the type check. It reports that the website has no view for the component.
4. Connect it to a React component in `clinic-cards.tsx`. We already had one, on the plan page.
5. Change the instructions of the assistant for this kind of question.

Reading, checking, correcting, saving and drawing needed no new code.

## What we found out

Tried with the real DeepSeek before any of this was built.

- **A description is part of the prompt.** The prompt does not say that `planId` is a number. The model wrote `"43"` instead of `43` in 4 of 15 cards. With "A number without quotes, such as 12" in the description, 1 of 53 cards was wrong, for another reason.
- **One error message is enough.** When the model got the error back, it corrected the card 10 out of 10 times.
- **No card when none is needed.** 10 of 10 simple questions were answered in plain text.
- **It is fast.** The card was there after 0.7 to 1.1 seconds, for 20 to 45 tokens of output.
- **The browser side is lenient by default.** It accepts a component that is not in the catalog. `STRICT_VALIDATION` refuses it.
- **Unknown properties need a strict schema.** With `z.object` the browser side accepts properties we never defined. With `z.strictObject` it refuses them.
- **Removing components from the basic catalog is not enough.** Its instructions still tell the model about `Image`.
- **`allowedMessages` changes the prompt, not the check.** With only `createSurface`, the model no longer learns to update or delete a card, which makes no sense in our chat. If it writes `deleteSurface` anyway, the package still lets it through.
- **A card can be sent before its mistake is found.** When a later line is wrong, the first part has already gone out, and the app has to take it away again.

## Careful with Zod

A2UI needs Zod 3 and our API uses Zod 4. They cannot be mixed: a schema from Zod 4 in the catalog loses its properties. `packages/catalog` therefore has its own Zod 3.

Zod 3 has a known problem, [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5): checking a very long list can use up the memory. There is no fix for Zod 3, and [A2UI is discussing it](https://github.com/a2ui-project/a2ui/issues/4192). Our rule: A2UI's Zod only checks the short answers of the model. Everything a browser sends to our API is checked with Zod 4.

## Where to read more

- [The specification of A2UI 1.0](https://a2ui.org/specification/v1.0-a2ui/)
- [Catalogs](https://a2ui.org/concepts/catalogs/)
- [When to use A2UI, and when not](https://a2ui.org/when-to-use-a2ui/)
