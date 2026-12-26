<p align="center">
  <a href="https://anbu-portfolio-seven.vercel.app"><img src="./chennai.svg" width="100%" alt="Anbu Selvan T · AI and Embedded Systems · Chennai, India. Open my portfolio." /></a>
</p>

<p align="center">
  <a href="https://anbu-portfolio-seven.vercel.app"><strong>Portfolio</strong></a> &nbsp; · &nbsp;
  <a href="https://www.linkedin.com/in/anbu-selvan-t"><strong>LinkedIn</strong></a> &nbsp; · &nbsp;
  <a href="https://github.com/ANBU-SELVAN-1907/ESP32-BASED-GEMINI-AI-CHATBOT-WITH-WEBSERVER#quick-demo"><strong>Watch the ESP32 demo ↗</strong></a>
</p>

I'm **Anbu**, an AI and Data Science student in Chennai. I like building things that work away from a laptop screen. One of my favorite design problems is getting a whole conversation to fit on a display smaller than my thumb.

## Selected projects

<p align="center">
  <a href="https://github.com/ANBU-SELVAN-1907/raspberry-4b-4gb-voice-assistant-live-v1-"><img src="./jarvis.svg" width="49%" alt="Jarvis — offline voice assistant with an ESP32 display" /></a>
  <a href="https://github.com/ANBU-SELVAN-1907/ISAIHUB-Downloads"><img src="./isaihub.svg" width="49%" alt="ISAIHUB — Android and Windows music player with per-song EQ. View releases." /></a>
</p>
<p align="center">
  <a href="https://github.com/ANBU-SELVAN-1907/MINI-REALTIME-WEATHER-STATION-USING-ESP8266-WITH-WINDMAP"><img src="./weather.svg" width="49%" alt="Weather Lab — ESP8266 sensor dashboard and live wind map" /></a>
  <a href="https://github.com/ANBU-SELVAN-1907/ESP32-BASED-GEMINI-AI-CHATBOT-WITH-WEBSERVER"><img src="./gemini.svg" width="49%" alt="ESP32 Chat — a web chat that scrolls Gemini replies on an OLED" /></a>
</p>

<details>
<summary><strong>Inside Jarvis</strong> · What happens after I say “Hey Jarvis”?</summary>

My laptop handles speech recognition, runs the language model and speaks the answer offline. It also streams the reply over USB to an ESP32. The board keeps the assistant’s status at the top of the OLED while the words scroll underneath. Unplug the display and the conversation still works.

[See the wiring diagram](https://github.com/ANBU-SELVAN-1907/raspberry-4b-4gb-voice-assistant-live-v1-/blob/main/esp32/oled-wiring.svg) · [Explore the firmware](https://github.com/ANBU-SELVAN-1907/raspberry-4b-4gb-voice-assistant-live-v1-/tree/main/esp32/jarvis_oled)

</details>

<details>
<summary><strong>Inside Weather Lab</strong> · Which readings come from my desk?</summary>

The ESP8266 serves a dashboard that updates every second. Temperature, humidity and the MQ135 signal come from local sensors. The wind map comes from Windy, and Open-Meteo supplies the seven-day forecast.

[See the hardware and dashboard](https://github.com/ANBU-SELVAN-1907/MINI-REALTIME-WEATHER-STATION-USING-ESP8266-WITH-WINDMAP#outputs)

</details>

## The OLED challenge

Jarvis has **128 pixels** across. Each character uses **6 pixels**, including spacing. How many complete characters fit on one line? Open a guess.

<details>
<summary><kbd>20</kbd> &nbsp; characters</summary>

That uses 120 pixels. Eight are still free, enough for one more letter.

</details>

<details>
<summary><kbd>21</kbd> &nbsp; characters</summary>

**Exactly.** The line below uses 126 pixels, leaving two spare.

```text
HELLO FROM CHENNAI :)
```

[See how Jarvis wraps longer replies](https://github.com/ANBU-SELVAN-1907/raspberry-4b-4gb-voice-assistant-live-v1-/blob/main/esp32/README.md#readability-and-scrolling)

</details>

<details>
<summary><kbd>22</kbd> &nbsp; characters</summary>

That would need 132 pixels. The last character would run four pixels off the edge.

</details>

<br />

<a href="https://github.com/ANBU-SELVAN-1907?tab=repositories"><img src="./metro.svg" width="100%" alt="Browse all my GitHub projects" /></a>

