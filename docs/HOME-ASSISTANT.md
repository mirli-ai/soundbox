# Use Mirli with Home Assistant

This guide connects Home Assistant to Mirli, so its voice assistants can speak
with your voices and understand you with a model on your own computer. Mirli
speaks the
[Wyoming protocol](https://github.com/OHF-Voice/wyoming), which Home
Assistant's **Wyoming Protocol** integration connects to.

> [!WARNING]
> Wyoming has no password and no encryption. Anything that can reach the port
> can use your voices and models, and Mirli's
> [access token](./INSTALL-ACCESS.md#access-token) does not protect it. Never
> forward the port to the internet.

## Before you begin

- Install a speech model, a transcription model, or both, as described in
  [Install a model](./MODELS.md). Home Assistant is offered what is installed.
- Give the computer that runs Mirli a fixed address on your network.

## Turn on the Wyoming server

1. In Mirli, go to **Settings** > **Home Assistant** and turn on
   **Wyoming server**.
2. If Home Assistant runs on another device, or in a virtual machine or a
   container on this one, turn on **Allow other devices**.
3. Note the address shown under **Wyoming server**, such as
   `192.168.1.20:10200`.

With **Allow other devices** off, only programs on the same computer can
connect. With it on, Mirli answers private network addresses and refuses
public ones.

If your firewall asks, allow Mirli on private networks only.

## Add Mirli to Home Assistant

1. In Home Assistant, go to **Settings** > **Devices & services**.
2. Select **Add integration**, then search for **Wyoming Protocol**.
3. Enter the host and port from the previous section.
4. Go to **Settings** > **Voice assistants** and select **Add assistant**, or
   open one you have.
5. Under **Speech-to-text** and **Text-to-speech**, select **Mirli**, then a
   language and a voice.

Home Assistant reads the list of voices when the integration loads. After you
add a voice or a model in Mirli, reload the integration to see it.

## What Home Assistant gets

- **Voices**: the built-in voices of installed speech models, and your saved
  voices whose model is installed, under the languages each model speaks.
- **Speech as it is written**: when an assistant answers a sentence at a time,
  each sentence is read as soon as it is complete.
- **Transcription**: by the installed transcription models. Clips can be up to
  five minutes long.

Requests wait their turn behind other work in Mirli. The first one after a
pause is slower, because the model has to load. Nothing is saved to your
library. A model that may charge for each read is never offered.

Mirli does not provide wake words, intents or satellites over Wyoming.

## Run it in Docker

Publish the port as well as turning on both settings:

```bash
docker run -p 17494:17494 -p 10200:10200 <OTHER_OPTIONS> <IMAGE>
```

Docker can hide where a connection came from, so Mirli cannot tell a public
address from a private one. Use your firewall to keep the port private.

## Fix a connection

| What you see | What to do |
|---|---|
| Home Assistant reports that it failed to connect | Check that an address is shown under **Wyoming server**, that **Allow other devices** is on, and that the firewall allows the port |
| **Port 10200 is in use by another program** in Mirli | Set another **Port** in Mirli, then use it in Home Assistant |
| Home Assistant reports no services | Install a speech or transcription model in Mirli, then try again |
| A voice is missing | Install the model it was made on, then reload the integration |

To switch the feature off for everyone who uses a server, set
`MIRLI_DISABLE=wyoming`. See
[Capability switches](./INSTALL-ACCESS.md#capability-switches).

## What's next

- [Voice Lab](./VOICE-LAB.md)
- [Access control](./INSTALL-ACCESS.md)
- [Get the Wyoming status](./API-SERVER.md#get-wyoming-status)
