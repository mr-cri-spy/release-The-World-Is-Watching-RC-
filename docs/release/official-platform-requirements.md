# Official Platform Requirements (YouTube Playables)

| Requirement | Official source | Current requirement | Our implementation | Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Initial Bundle | Google Playables Docs | < 30 MiB | 1.05 MiB (gzipped) | Vite build output | VERIFIED |
| Total Bundle | Google Playables Docs | < 250 MiB | 3.1 MiB (uncompressed JS) | Vite build output | VERIFIED |
| Save Data Limit | Google Playables Docs | < 3 MiB | ~5 KiB JSON | Local Storage inspection | VERIFIED |
| Load Time | Google Playables Docs | < 5 seconds | ~3.0s startup | Puppeteer metrics | VERIFIED |
| Memory Limit | Google Playables Docs | < 512 MB JS Heap | ~24 MB peak | Chrome Performance API | VERIFIED |
