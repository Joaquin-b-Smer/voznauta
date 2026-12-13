# VozNauta by JoApps

Aplicación web 100% local, gratuita y privada para pasar **voz a texto** directamente en el navegador (WebGPU + CPU WASM), con el diseño y estándar de privacidad de la suite **Nauta** de [JoApps](https://joapps.com.ar).

## Funcionalidades incluidas (Fase 1 + Fase 2)

- **IA Local (Whisper vía Transformers.js + ONNX WebGPU / WASM):** 4 perfiles de modelo (*Tiny, Base, Small, Large v3 Turbo*), caché persistente en el navegador para uso offline, detección automática de idioma y traducción nativa al inglés.
- **Subida de Archivos y Lotes:** soporte para notas de voz de WhatsApp (`.ogg` / `.opus`), `MP3`, `WAV`, `M4A`, `FLAC`, `MP4`, `WebM` y `MOV`, con cola múltiple y opción de unir en una sola transcripción cronológica.
- **Pre-procesamiento y VAD local:** recorte inteligente de silencios largos con remapeo exacto de timestamps, filtro de ruido grave (85 Hz) y normalización de volumen.
- **Dictado en Vivo dual:** modo *Instantáneo* (Web Speech API con comandos de puntuación por voz) y modo *100% Privado Offline* (micrófono + VAD por bloques → Whisper local).
- **Grabación de Audio y Reuniones sin Bots:** captura de micrófono o *Pestaña + Micrófono* en estéreo (Canal Izq = Vos, Canal Der = Reunión) con separación automática de hablantes.
- **Editor Sincronizado:** reproductor con forma de onda (*waveform*) clicable, velocidad variable (`0.75x`–`2x`), atajos de teclado, renombrado global de hablantes, limpieza de muletillas en 1 clic, buscar/reemplazar global, glosario personalizado y deshacer.
- **Editor de Subtítulos (SRT / VTT):** presets para Reels/TikTok (28 chars), YouTube (42 chars) y TV/Ancho (52 chars), con indicador de velocidad de lectura (CPS).
- **Prompts IA en 1 clic + Exportación completa:** copiar con prompts listos para ChatGPT/Gemini/Claude (resumen, minuta, apuntes/flashcards, email, artículo) y exportar a **Word (`.docx`), PDF (`.pdf`), SRT, VTT, Markdown (`.md`), TXT, CSV y JSON**.
- **Historial Local (IndexedDB):** búsqueda local, respaldo/importación JSON y borrado completo.
- **Bilingüe ES / EN + Dark/Light Mode + PWA instalable.**

## Desarrollo local

```bash
npm install
npm run dev
```

## Build de producción

```bash
npm run build
npm run preview
```
