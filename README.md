# Luger for SillyTavern

Adds **Luger** to SillyTavern's Chat Completion sources.

[Luger](https://luger.ai) is an AI chat with an OpenAI-compatible Chat Completions API. With this extension you pick Luger by name in the source list, enter a key and connect: the endpoint, the model list and the request fields are already set.

## Requirements

- SillyTavern 1.20.0 or newer. Until that release is out, use the `staging` branch. SillyTavern 1.19.1 and older have no provider API: the extension shows a warning there and adds nothing, so connect by hand with the [setup guide](https://luger.ai/integrations/sillytavern).
- A Luger API key: sign in at <https://luger.ai>, then open <https://luger.ai/balance?tab=api>. Keys start with `lgr_`. A welcome balance is credited after you sign in with a confirmed email, and the API spends it the same way as a top-up. There is no subscription.

## Install

1. In SillyTavern, open **Extensions > Install extension**.
2. Paste `https://github.com/millionerweek-ui/SillyTavern-Luger` and confirm.

## Connect

1. Open **API Connections** and set **API** to **Chat Completion**.
2. Under **Chat Completion Source**, pick **Luger** in the **Custom Providers** group.
3. Enter your API key, or pick one you saved before.
4. Click **Connect**. `luger-v2` is preselected; choose another model if you want one.
5. Click **Test Message**. Connect only reads the public model list and does not check the key. Test Message sends a real request with it.

## Models

| Model | What it is |
| --- | --- |
| `luger-v2` | Main model: long context, tools, image input. |
| `luger-v1` | Fast and low cost. Image input. |
| `luger-v2-pro` | Strongest. Does not accept image input. |

After connecting, the list comes from `https://luger.ai/v1/models`. It also contains `luger` (an alias of `luger-v1`) and `luger-embed-small` / `luger-embed-large`, which are embedding models and do not answer chat requests.

Each chat model has a context window of 1,048,576 tokens and replies up to 32,768 tokens. To set a context size above SillyTavern's default limit, tick **Unlocked Context Size** above the **Context Size (tokens)** slider.

## What the extension changes

| Setting | While Luger is selected |
| --- | --- |
| Top K, Min P, Repetition Penalty | Shown, and sent with each request. The Custom source does not send them by itself. A slider left at its neutral value (Top K 0, Min P 0, Repetition Penalty 1) is not sent. |
| Multiple swipes per generation, Logit Bias | Hidden and removed from the request: the API ignores them. |
| Reasoning Effort, Verbosity | Hidden. SillyTavern sends them only to model IDs it knows as OpenAI reasoning models, so they would do nothing here. |

Temperature, Top P, Frequency Penalty, Presence Penalty, Seed, custom stopping strings, function calling and streaming work as they do for Custom (OpenAI-compatible). If your **Additional Parameters** already set `top_k`, `min_p` or `repetition_penalty`, your value is kept and the slider is not sent.

## Good to know

- **401** means the key is incomplete or revoked.
- **402** means the balance does not cover the request. Before each request Luger reserves the cost of the longest possible reply, so lower **Max Response Length** or top up. Only actual usage is charged.
- The limit is 120 requests per minute per key.
- `luger-v2-pro` rejects messages with images. Send those to `luger-v2`.
- The API is Chat Completions only. Text Completion mode is not supported.
- Requests that another extension sends through a Connection Profile do not carry Top K, Min P and Repetition Penalty.
- If you remove the extension, the saved connection (endpoint, model, key choice) keeps working. Top K, Min P and Repetition Penalty are no longer sent.

## Privacy

The extension makes no network requests of its own and never sees your key. SillyTavern stores the key and sends your prompts with it from the SillyTavern server on your machine to `https://luger.ai/v1`. Nothing is sent anywhere else.

## Support

- Setup guide: <https://luger.ai/integrations/sillytavern>
- API reference: <https://luger.ai/developers>
- Help with this extension, the API, keys or billing: <https://luger.ai/support>
- Problems with SillyTavern itself belong in the [SillyTavern issue tracker](https://github.com/SillyTavern/SillyTavern/issues).

This extension is maintained by Luger. Luger is not affiliated with SillyTavern.

Last verified with SillyTavern `staging` (commit `1bcdeee`, package version 1.19.1) on 2026-12-13.

## License

AGPL-3.0. This extension is based on the [SillyTavern provider extension example](https://github.com/SillyTavern/Extension-ProviderExample), which is AGPL-3.0.
