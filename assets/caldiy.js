/* 찰떡도구 2027 달력 DIY 엔진
   - 모든 처리는 브라우저 안에서. 사진과 꾸민 내용은 이 기기의 IndexedDB에만 저장(서버 전송 없음)
   - 스티커·도구 아이콘: Phosphor Icons (MIT, https://phosphoricons.com)
   - PDF 저장: pdf-lib (MIT, assets/pdf-lib.min.js) */
(()=>{
'use strict';
const STK={"heart":"M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z","star":"M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z","gift":"M216,72H180.92c.39-.33.79-.65,1.17-1A29.53,29.53,0,0,0,192,49.57,32.62,32.62,0,0,0,158.44,16,29.53,29.53,0,0,0,137,25.91a54.94,54.94,0,0,0-9,14.48,54.94,54.94,0,0,0-9-14.48A29.53,29.53,0,0,0,97.56,16,32.62,32.62,0,0,0,64,49.57,29.53,29.53,0,0,0,73.91,71c.38.33.78.65,1.17,1H40A16,16,0,0,0,24,88v32a16,16,0,0,0,16,16v64a16,16,0,0,0,16,16h60a4,4,0,0,0,4-4V120H40V88h80v32h16V88h80v32H136v92a4,4,0,0,0,4,4h60a16,16,0,0,0,16-16V136a16,16,0,0,0,16-16V88A16,16,0,0,0,216,72ZM84.51,59a13.69,13.69,0,0,1-4.5-10A16.62,16.62,0,0,1,96.59,32h.49a13.69,13.69,0,0,1,10,4.5c8.39,9.48,11.35,25.2,12.39,34.92C109.71,70.39,94,67.43,84.51,59Zm87,0c-9.49,8.4-25.24,11.36-35,12.4C137.7,60.89,141,45.5,149,36.51a13.69,13.69,0,0,1,10-4.5h.49A16.62,16.62,0,0,1,176,49.08,13.69,13.69,0,0,1,171.49,59Z","balloon":"M128,16a88.1,88.1,0,0,0-88,88c0,23.43,9.4,49.42,25.13,69.5,12.08,15.41,26.5,26,41.91,31.09L96.65,228.85A8,8,0,0,0,104,240h48a8,8,0,0,0,7.35-11.15L149,204.59c15.4-5.07,29.83-15.68,41.91-31.09C206.6,153.42,216,127.43,216,104A88.1,88.1,0,0,0,128,16Zm49.32,87.89A8.52,8.52,0,0,1,176,104a8,8,0,0,1-7.88-6.68,41.29,41.29,0,0,0-33.43-33.43,8,8,0,1,1,2.64-15.78,57.5,57.5,0,0,1,46.57,46.57A8,8,0,0,1,177.32,103.89Z","cake":"M208,88H136V79a32.06,32.06,0,0,0,24-31c0-28-26.44-45.91-27.56-46.66a8,8,0,0,0-8.88,0C122.44,2.09,96,20,96,48a32.06,32.06,0,0,0,24,31v9H48a24,24,0,0,0-24,24v23.33a40.84,40.84,0,0,0,8,24.24V200a24,24,0,0,0,24,24H200a24,24,0,0,0,24-24V159.57a40.84,40.84,0,0,0,8-24.24V112A24,24,0,0,0,208,88ZM112,48c0-13.57,10-24.46,16-29.79,6,5.33,16,16.22,16,29.79a16,16,0,0,1-32,0Zm104,87.33c0,13.25-10.46,24.31-23.32,24.66A24,24,0,0,1,168,136a8,8,0,0,0-16,0,24,24,0,0,1-48,0,8,8,0,0,0-16,0,24,24,0,0,1-24.68,24C50.46,159.64,40,148.58,40,135.33V112a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8Z","confetti":"M111.49,52.63a15.8,15.8,0,0,0-26,5.77L33,202.78A15.83,15.83,0,0,0,47.76,224a16,16,0,0,0,5.46-1l144.37-52.5a15.8,15.8,0,0,0,5.78-26ZM65.14,161.13l19.2-52.79,63.32,63.32-52.8,19.2ZM160,72a37.8,37.8,0,0,1,3.84-15.58C169.14,45.83,179.14,40,192,40c6.7,0,11-2.29,13.65-7.21A22,22,0,0,0,208,23.94,8,8,0,0,1,224,24c0,12.86-8.52,32-32,32-6.7,0-11,2.29-13.65,7.21A22,22,0,0,0,176,72.06,8,8,0,0,1,160,72ZM136,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm101.66,82.34a8,8,0,1,1-11.32,11.31l-16-16a8,8,0,0,1,11.32-11.32Zm4.87-42.75-24,8a8,8,0,0,1-5.06-15.18l24-8a8,8,0,0,1,5.06,15.18Z","crown":"M248,80a28,28,0,1,0-51.12,15.77l-26.79,33L146,73.4a28,28,0,1,0-36.06,0L85.91,128.74l-26.79-33a28,28,0,1,0-26.6,12L47,194.63A16,16,0,0,0,62.78,208H193.22A16,16,0,0,0,209,194.63l14.47-86.85A28,28,0,0,0,248,80ZM128,40a12,12,0,1,1-12,12A12,12,0,0,1,128,40ZM24,80A12,12,0,1,1,36,92,12,12,0,0,1,24,80ZM220,92a12,12,0,1,1,12-12A12,12,0,0,1,220,92Z","smiley":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM92,96a12,12,0,1,1-12,12A12,12,0,0,1,92,96Zm82.92,60c-10.29,17.79-27.39,28-46.92,28s-36.63-10.2-46.92-28a8,8,0,1,1,13.84-8c7.47,12.91,19.21,20,33.08,20s25.61-7.1,33.08-20a8,8,0,1,1,13.84,8ZM164,120a12,12,0,1,1,12-12A12,12,0,0,1,164,120Z","sun":"M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm8,24a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z","moon-stars":"M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm65.14,94.33A88.07,88.07,0,0,1,105.67,46.86a8,8,0,0,0-10.6-9.06A96,96,0,1,0,218.2,160.93a8,8,0,0,0-9.06-10.6Z","cloud":"M160.06,40A88.1,88.1,0,0,0,81.29,88.67h0A87.48,87.48,0,0,0,72,127.73,8.18,8.18,0,0,1,64.57,136,8,8,0,0,1,56,128a103.66,103.66,0,0,1,5.34-32.92,4,4,0,0,0-4.75-5.18A64.09,64.09,0,0,0,8,152c0,35.19,29.75,64,65,64H160a88.09,88.09,0,0,0,87.93-91.48C246.11,77.54,207.07,40,160.06,40Z","rainbow":"M128,48A120.13,120.13,0,0,0,8,168v16a8,8,0,0,0,8,8H240a8,8,0,0,0,8-8V168A120.13,120.13,0,0,0,128,48Zm32,128a8,8,0,0,1-8-8,24,24,0,0,0-48,0,8,8,0,0,1-16,0,40,40,0,0,1,80,0A8,8,0,0,1,160,176Zm32,0a8,8,0,0,1-8-8,56,56,0,0,0-112,0,8,8,0,0,1-16,0,72,72,0,0,1,144,0A8,8,0,0,1,192,176Zm32,0a8,8,0,0,1-8-8,88,88,0,0,0-176,0,8,8,0,0,1-16,0,104,104,0,0,1,208,0A8,8,0,0,1,224,176Z","umbrella":"M240,126.63A112.21,112.21,0,0,0,128,24h0A112.21,112.21,0,0,0,16.05,126.63,16,16,0,0,0,32,144h88v56a32,32,0,0,0,64,0,8,8,0,0,0-16,0,16,16,0,0,1-32,0V144h88a16,16,0,0,0,16-17.37ZM32,128a96.15,96.15,0,0,1,76.2-85.89C96.48,58,81.85,86.11,80.17,128H32Zm143.83,0c-1.68-41.89-16.31-70-28-85.94A96.07,96.07,0,0,1,224,128Z","snowflake":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm42.37,119.22,18.94-6.76a8,8,0,1,1,5.38,15.08l-15.48,5.52,4.52,16.87a8,8,0,0,1-5.66,9.8A8.23,8.23,0,0,1,176,184a8,8,0,0,1-7.73-5.93l-5.57-20.8L136,141.86v30.83l13.66,13.65a8,8,0,0,1-11.32,11.32L128,187.31l-10.34,10.35a8,8,0,0,1-11.32-11.32L120,172.69V141.86L93.3,157.27l-5.57,20.8A8,8,0,0,1,80,184a8.23,8.23,0,0,1-2.07-.27,8,8,0,0,1-5.66-9.8l4.52-16.87-15.48-5.52a8,8,0,0,1,5.38-15.08l18.94,6.76L112,128,85.63,112.78l-18.94,6.76A8.18,8.18,0,0,1,64,120a8,8,0,0,1-2.69-15.54l15.48-5.52L72.27,82.07a8,8,0,0,1,15.46-4.14l5.57,20.8L120,114.14V83.31L106.34,69.66a8,8,0,0,1,11.32-11.32L128,68.69l10.34-10.35a8,8,0,0,1,11.32,11.32L136,83.31v30.83l26.7-15.41,5.57-20.8a8,8,0,0,1,15.46,4.14l-4.52,16.87,15.48,5.52A8,8,0,0,1,192,120a8.18,8.18,0,0,1-2.69-.46l-18.94-6.76L144,128Z","flower":"M210.35,129.36c-.81-.47-1.7-.92-2.62-1.36.92-.44,1.81-.89,2.62-1.36a40,40,0,1,0-40-69.28c-.81.47-1.65,1-2.48,1.59.08-1,.13-2,.13-3a40,40,0,0,0-80,0c0,.94,0,1.94.13,3-.83-.57-1.67-1.12-2.48-1.59a40,40,0,1,0-40,69.28c.81.47,1.7.92,2.62,1.36-.92.44-1.81.89-2.62,1.36a40,40,0,1,0,40,69.28c.81-.47,1.65-1,2.48-1.59-.08,1-.13,2-.13,2.95a40,40,0,0,0,80,0c0-.94-.05-1.94-.13-2.95.83.57,1.67,1.12,2.48,1.59A39.79,39.79,0,0,0,190.29,204a40.43,40.43,0,0,0,10.42-1.38,40,40,0,0,0,9.64-73.28ZM128,156a28,28,0,1,1,28-28A28,28,0,0,1,128,156Z","flower-tulip":"M208,48a87.48,87.48,0,0,0-35.36,7.43c-15.1-25.37-39.92-38-41.06-38.59a8,8,0,0,0-7.16,0c-1.14.58-26,13.22-41.06,38.59A87.48,87.48,0,0,0,48,48a8,8,0,0,0-8,8V96a88.11,88.11,0,0,0,80,87.63v35.43L83.58,200.84a8,8,0,1,0-7.16,14.32l48,24a8,8,0,0,0,7.16,0l48-24a8,8,0,0,0-7.16-14.32L136,219.06V183.63A88.11,88.11,0,0,0,216,96V56A8,8,0,0,0,208,48ZM56,96V64.44A72.1,72.1,0,0,1,120,136v31.56A72.1,72.1,0,0,1,56,96Zm144,0a72.1,72.1,0,0,1-64,71.56V136a72.1,72.1,0,0,1,64-71.56Z","leaf":"M223.45,40.07a8,8,0,0,0-7.52-7.52C139.8,28.08,78.82,51,52.82,94a87.09,87.09,0,0,0-12.76,49A101.72,101.72,0,0,0,46.7,175.2a4,4,0,0,0,6.61,1.43l85-86.3a8,8,0,0,1,11.32,11.32L56.74,195.94,42.55,210.13a8.2,8.2,0,0,0-.6,11.1,8,8,0,0,0,11.71.43l16.79-16.79c14.14,6.84,28.41,10.57,42.56,11.07q1.67.06,3.33.06A86.93,86.93,0,0,0,162,203.18C205,177.18,227.93,116.21,223.45,40.07Z","tree-evergreen":"M231.19,195.51A8,8,0,0,1,224,200H136v40a8,8,0,0,1-16,0V200H32a8,8,0,0,1-6.31-12.91l46-59.09H48a8,8,0,0,1-6.34-12.88l80-104a8,8,0,0,1,12.68,0l80,104A8,8,0,0,1,208,128H184.36l45.95,59.09A8,8,0,0,1,231.19,195.51Z","butterfly":"M128,100.17a108.42,108.42,0,0,0-8-12.64V56a8,8,0,0,1,16,0V87.53A108.42,108.42,0,0,0,128,100.17ZM232.7,50.48C229,45.7,221.84,40,209,40c-16.85,0-38.46,11.28-57.81,30.16A140.07,140.07,0,0,0,136,87.53V180a8,8,0,0,1-16,0V87.53a140.07,140.07,0,0,0-15.15-17.37C85.49,51.28,63.88,40,47,40,34.16,40,27,45.7,23.3,50.48c-6.82,8.77-12.18,24.08-.21,71.2,6.05,23.83,19.51,33,30.63,36.42A44,44,0,0,0,128,205.27a44,44,0,0,0,74.28-47.17c11.12-3.4,24.57-12.59,30.63-36.42C239.63,95.24,244.85,66.1,232.7,50.48Z","cat":"M222.83,33.54a16,16,0,0,0-18.14,3.15c-.14.14-.26.27-.38.41L187.05,57A111.28,111.28,0,0,0,69,57L51.69,37.1c-.12-.14-.24-.27-.38-.41a16,16,0,0,0-18.14-3.15A16.4,16.4,0,0,0,24,48.46V136c0,49,40.06,89.63,91.56,95.32a4,4,0,0,0,4.44-4v-32l-13.42-13.43a8.22,8.22,0,0,1-.41-11.37,8,8,0,0,1,11.49-.18L128,180.68l10.34-10.35a8,8,0,0,1,11.49.18,8.22,8.22,0,0,1-.41,11.37L136,195.31v32a4,4,0,0,0,4.44,4C191.94,225.62,232,185,232,136V48.46A16.4,16.4,0,0,0,222.83,33.54ZM84,152a12,12,0,1,1,12-12A12,12,0,0,1,84,152Zm20-64a8,8,0,1,1-16,0V69a8,8,0,0,1,16,0Zm32,0a8,8,0,1,1-16,0V64a8,8,0,0,1,16,0Zm16,0V69a8,8,0,0,1,16,0V88a8,8,0,1,1-16,0Zm20,64a12,12,0,1,1,12-12A12,12,0,0,1,172,152Z","dog":"M239.71,125l-16.42-88a16,16,0,0,0-19.61-12.58l-.31.09L150.85,40h-45.7L52.63,24.56l-.31-.09A16,16,0,0,0,32.71,37.05L16.29,125a15.77,15.77,0,0,0,9.12,17.52A16.26,16.26,0,0,0,32.12,144,15.48,15.48,0,0,0,40,141.84V184a40,40,0,0,0,40,40h96a40,40,0,0,0,40-40V141.85a15.5,15.5,0,0,0,7.87,2.16,16.31,16.31,0,0,0,6.72-1.47A15.77,15.77,0,0,0,239.71,125ZM176,208H136V195.31l13.66-13.65a8,8,0,0,0-11.32-11.32L128,180.69l-10.34-10.35a8,8,0,0,0-11.32,11.32L120,195.31V208H80a24,24,0,0,1-24-24V123.11L107.93,56h40.14L200,123.11V184A24,24,0,0,1,176,208Zm-72-68a12,12,0,1,1-12-12A12,12,0,0,1,104,140Zm72,0a12,12,0,1,1-12-12A12,12,0,0,1,176,140Z","paw-print":"M240,108a28,28,0,1,1-28-28A28,28,0,0,1,240,108ZM72,108a28,28,0,1,0-28,28A28,28,0,0,0,72,108ZM92,88A28,28,0,1,0,64,60,28,28,0,0,0,92,88Zm72,0a28,28,0,1,0-28-28A28,28,0,0,0,164,88Zm23.12,60.86a35.3,35.3,0,0,1-16.87-21.14,44,44,0,0,0-84.5,0A35.25,35.25,0,0,1,69,148.82,40,40,0,0,0,88,224a39.48,39.48,0,0,0,15.52-3.13,64.09,64.09,0,0,1,48.87,0,40,40,0,0,0,34.73-72Z","coffee":"M208,80H32a8,8,0,0,0-8,8v48a96.3,96.3,0,0,0,32.54,72H32a8,8,0,0,0,0,16H208a8,8,0,0,0,0-16H183.46a96.59,96.59,0,0,0,27-40.09A40,40,0,0,0,248,128v-8A40,40,0,0,0,208,80Zm24,48a24,24,0,0,1-17.2,23,95.78,95.78,0,0,0,1.2-15V97.38A24,24,0,0,1,232,120ZM112,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Zm32,0V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0ZM80,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Z","music-notes":"M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z","airplane":"M240,136v32a8,8,0,0,1-8,8,7.61,7.61,0,0,1-1.57-.16L156,161v23.73l17.66,17.65A8,8,0,0,1,176,208v24a8,8,0,0,1-11,7.43l-37-14.81L91,239.43A8,8,0,0,1,80,232V208a8,8,0,0,1,2.34-5.66L100,184.69V161L25.57,175.84A7.61,7.61,0,0,1,24,176a8,8,0,0,1-8-8V136a8,8,0,0,1,4.42-7.16L100,89.06V44a28,28,0,0,1,56,0V89.06l79.58,39.78A8,8,0,0,1,240,136Z","house-simple":"M224,120v96a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a15.87,15.87,0,0,1,4.69-11.32l80-80a16,16,0,0,1,22.62,0l80,80A15.87,15.87,0,0,1,224,120Z","graduation-cap":"M176,207.24a119,119,0,0,0,16-7.73V240a8,8,0,0,1-16,0Zm11.76-88.43-56-29.87a8,8,0,0,0-7.52,14.12L171,128l17-9.06Zm64-29.87-120-64a8,8,0,0,0-7.52,0l-120,64a8,8,0,0,0,0,14.12L32,117.87v48.42a15.91,15.91,0,0,0,4.06,10.65C49.16,191.53,78.51,216,128,216a130,130,0,0,0,48-8.76V130.67L171,128l-43,22.93L43.83,106l0,0L25,96,128,41.07,231,96l-18.78,10-.06,0L188,118.94a8,8,0,0,1,4,6.93v73.64a115.63,115.63,0,0,0,27.94-22.57A15.91,15.91,0,0,0,224,166.29V117.87l27.76-14.81a8,8,0,0,0,0-14.12Z","baby":"M134.16,24.1a4,4,0,0,0-3.56,1.81C120.3,41.48,120,55.79,120,56a8,8,0,0,0,9.68,7.79A8.24,8.24,0,0,0,136,55.68,8,8,0,0,1,144.8,48a8.14,8.14,0,0,1,7.2,8.23,24,24,0,0,1-48-.27c0-.63.09-10.78,5.44-24a4,4,0,0,0-4.59-5.39A104.16,104.16,0,0,0,24.07,131.66C26,186.72,71.23,231,126.32,231.9a104,104,0,0,0,7.84-207.8ZM80,127.91a12,12,0,1,1,12,12A12,12,0,0,1,80,127.91Zm80.27,54.77a61,61,0,0,1-64.54,0,8,8,0,0,1,8.54-13.54,45,45,0,0,0,47.46,0,8,8,0,0,1,8.54,13.54ZM164,139.91a12,12,0,1,1,12-12A12,12,0,0,1,164,139.91Z","bell":"M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216Z","push-pin":"M235.33,104l-53.47,53.65c4.56,12.67,6.45,33.89-13.19,60A15.93,15.93,0,0,1,157,224c-.38,0-.75,0-1.13,0a16,16,0,0,1-11.32-4.69L96.29,171,53.66,213.66a8,8,0,0,1-11.32-11.32L85,159.71l-48.3-48.3A16,16,0,0,1,38,87.63c25.42-20.51,49.75-16.48,60.4-13.14L152,20.7a16,16,0,0,1,22.63,0l60.69,60.68A16,16,0,0,1,235.33,104Z","check-circle":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z","flag-banner":"M239.22,59.44l-45.63,95.82a3.54,3.54,0,0,1-.16.34l-34.21,71.84a8,8,0,1,1-14.44-6.88L173.62,160H40a8,8,0,0,1-5.66-13.66L76.69,104,34.34,61.66A8,8,0,0,1,40,48H232a8,8,0,0,1,7.22,11.44Z","sparkle":"M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z","fish":"M168,76a12,12,0,1,1-12-12A12,12,0,0,1,168,76Zm48.72,67.64c-19.37,34.9-55.44,53.76-107.24,56.1l-22,51.41A8,8,0,0,1,80.1,256l-.51,0a8,8,0,0,1-7.19-5.78L57.6,198.39,5.8,183.56a8,8,0,0,1-1-15.05l51.41-22c2.35-51.78,21.21-87.84,56.09-107.22,24.75-13.74,52.74-15.84,71.88-15.18,18.64.64,36,4.27,38.86,6a8,8,0,0,1,2.83,2.83c1.69,2.85,5.33,20.21,6,38.85C232.55,90.89,230.46,118.89,216.72,143.64Zm-4.3-100.07c-14.15-3-64.1-11-100.3,14.75a81.21,81.21,0,0,0-16,15.07,36,36,0,0,0,39.35,38.44,8,8,0,0,1,8.73,8.73,36,36,0,0,0,38.47,39.34,80.81,80.81,0,0,0,15-16C223.42,107.73,215.42,57.74,212.42,43.57Z","ice-cream":"M208,97.37V96A80,80,0,0,0,48,96v1.37A24,24,0,0,0,56,144h3.29l54.82,95.94a16,16,0,0,0,27.78,0L196.71,144H200a24,24,0,0,0,8-46.63ZM146.89,198.94,115.5,144h19.29l21.75,38.06ZM77.71,144H97.07l40.61,71.06L128,232Zm88,21.94L153.21,144h25.08Z"};

const Y=2027,WK='일월화수목금토',EN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const HOL={'01-01':'신정','02-06':'설날 연휴','02-07':'설날','02-08':'설날 연휴','02-09':'대체공휴일','03-01':'삼일절','05-01':'노동절','05-03':'대체공휴일','05-05':'어린이날','05-13':'부처님오신날','06-06':'현충일','07-17':'제헌절','07-19':'대체공휴일','08-15':'광복절','08-16':'대체공휴일','09-14':'추석 연휴','09-15':'추석','09-16':'추석 연휴','10-03':'개천절','10-04':'대체공휴일','10-09':'한글날','10-11':'대체공휴일','12-25':'기독탄신일','12-27':'대체공휴일'};
const THEMES={
  white:{n:'기본',bg:'#ffffff',ink:'#222326',mute:'#8b8e94',soft:'#f3f1ec',acc:'#c4401a',sun:'#d0402b',sat:'#3a66c4',line:'#dedbd4'},
  cream:{n:'크림',bg:'#fbf6ec',ink:'#3b302a',mute:'#9a8b7c',soft:'#f1e4cc',acc:'#b5673c',sun:'#c9503c',sat:'#4a6fa5',line:'#e5d8c2'},
  pink:{n:'벚꽃',bg:'#fff6f7',ink:'#4a2f36',mute:'#a8868d',soft:'#ffe1e7',acc:'#e0688a',sun:'#d9485f',sat:'#5b7bc9',line:'#f3d3d9'},
  mint:{n:'민트',bg:'#f3faf6',ink:'#24403a',mute:'#7f9a92',soft:'#d6efe3',acc:'#2f9e78',sun:'#d0503b',sat:'#3a72c4',line:'#cfe5da'},
  sky:{n:'하늘',bg:'#f4f8fe',ink:'#24324a',mute:'#8292ab',soft:'#dceafb',acc:'#3f7cc8',sun:'#d0503b',sat:'#3f7cc8',line:'#d3e0f2'},
  lav:{n:'라벤더',bg:'#f8f5fd',ink:'#352c4a',mute:'#958aa8',soft:'#e8defa',acc:'#7c5cc4',sun:'#d04b5b',sat:'#4f6fc8',line:'#e1d8f0'},
  mono:{n:'잉크 절약',bg:'#ffffff',ink:'#111111',mute:'#777777',soft:'#ffffff',acc:'#111111',sun:'#111111',sat:'#555555',line:'#bbbbbb',outline:1},
  night:{n:'밤하늘',bg:'#15171e',ink:'#ecebf3',mute:'#9a9cb0',soft:'#23263a',acc:'#f2c14e',sun:'#ff7b72',sat:'#79a8ff',line:'#33374a',dark:1}};
const FONTS={plex:{n:'기본 (플렉스)',f:'"IBM Plex Sans KR"'},gowun:{n:'고운돋움',f:'"Gowun Dodum"',g:'Gowun+Dodum'},batang:{n:'고운바탕',f:'"Gowun Batang"',g:'Gowun+Batang:wght@400;700'},jua:{n:'주아',f:'"Jua"',g:'Jua'},gaegu:{n:'개구 (손글씨)',f:'"Gaegu"',g:'Gaegu:wght@400;700'},pen:{n:'나눔 펜 (손글씨)',f:'"Nanum Pen Script"',g:'Nanum+Pen+Script'},dohyeon:{n:'도현',f:'"Do Hyeon"',g:'Do+Hyeon'}};
const SW=['#222326','#ffffff','#e0453a','#f08a24','#f5c518','#3aa564','#36b9a8','#3a78d8','#24356b','#8a5cd6','#f07aa8','#8a5a3c','#9a9a9a'];
const STKN={heart:'하트',star:'별',sparkle:'반짝',gift:'선물',balloon:'풍선',cake:'케이크',confetti:'축하',crown:'왕관',smiley:'웃음',sun:'해','moon-stars':'달',cloud:'구름',rainbow:'무지개',umbrella:'우산',snowflake:'눈송이',flower:'꽃','flower-tulip':'튤립',leaf:'잎','tree-evergreen':'나무',butterfly:'나비',cat:'고양이',dog:'강아지','paw-print':'발자국',fish:'물고기',coffee:'커피','ice-cream':'아이스크림','music-notes':'음표',airplane:'비행기','house-simple':'집','graduation-cap':'졸업',baby:'아기',bell:'종','push-pin':'압정','check-circle':'체크','flag-banner':'깃발'};
const $=id=>document.getElementById(id);
const S=window.Site||{toast:t=>console.log(t),save:async()=>true};
const root=document.getElementById('cd');if(!root)return;
const BASE=root.dataset.base||'/assets/';

/* ---------- 상태 ---------- */
let cfg={theme:'white',acc:'',orient:'p',lay:'deco',start:0,font:'plex',ev:[]};
let pages={},seq=1;
const now=new Date();let pg=now.getFullYear()===Y?now.getMonth()+1:1;
let tool='pen',col='#222326',size={pen:12,hl:44,era:50},tfs=120,tfont='gaegu',stk='heart';
let sel=null,panMode=false,play=null;
const IM=new Map(),hist={};
const cur=()=>pages[pg]||(pages[pg]=[]);

/* ---------- 저장 (IndexedDB) ---------- */
let dbp=null;
function db(){return dbp||(dbp=new Promise((ok,no)=>{try{const r=indexedDB.open('tteok-caldiy',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}))}
async function idb(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),s=t.objectStore('kv');const r=fn(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})}
const put=(k,v)=>idb('readwrite',s=>s.put(v,k)).catch(()=>{});
const get=k=>idb('readonly',s=>s.get(k)).catch(()=>undefined);
const del=k=>idb('readwrite',s=>s.delete(k)).catch(()=>{});
const keys=()=>idb('readonly',s=>s.getAllKeys()).catch(()=>[]);
let svT=0;function saveSoon(){clearTimeout(svT);svT=setTimeout(()=>put('state',{v:1,cfg,pages,seq}),400);marks()}

/* ---------- 모양 계산 ---------- */
const dim=cf=>(cf||cfg).orient==='p'?{W:2100,H:2970}:{W:2970,H:2100};
function th(cf){cf=cf||cfg;const t=Object.assign({},THEMES[cf.theme]||THEMES.white);if(cf.acc)t.acc=cf.acc;return t}
const ff=k=>(FONTS[k]||FONTS.plex).f+',"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function lay(p,cf){cf=cf||cfg;const {W,H}=dim(cf),m=110;
  if(p===13)return{deco:null,head:{x:m,y:m,w:W-2*m,h:230},grid:{x:m,y:m+290,w:W-2*m,h:H-2*m-290}};
  if(cf.lay==='full')return{deco:null,head:{x:m,y:m,w:W-2*m,h:230},grid:{x:m,y:m+260,w:W-2*m,h:H-2*m-260}};
  if(cf.orient==='p'){const dh=Math.round(H*.4),hy=m+dh+50;return{deco:{x:m,y:m,w:W-2*m,h:dh},head:{x:m,y:hy,w:W-2*m,h:190},grid:{x:m,y:hy+210,w:W-2*m,h:H-m-(hy+210)}}}
  const dw=Math.round(W*.36),x0=m+dw+70;return{deco:{x:m,y:m,w:dw,h:H-2*m},head:{x:x0,y:m,w:W-m-x0,h:200},grid:{x:x0,y:m+230,w:W-m-x0,h:H-2*m-230}}}
const p2=n=>String(n).padStart(2,'0');
function evs(cf,m,d){return(cf.ev||[]).filter(e=>e.m===m&&e.d===d)}
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fit(c,s,w){if(c.measureText(s).width<=w)return s;while(s.length>1&&c.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'}

/* ---------- 달력 그리기 ---------- */
function drawBg(c,p,cf,hint){const {W,H}=dim(cf),T=th(cf),L=lay(p,cf);c.fillStyle=T.bg;c.fillRect(0,0,W,H);
  if(L.deco){const d=L.deco;if(T.outline){c.strokeStyle=T.line;c.lineWidth=4;c.setLineDash([18,14]);rr(c,d.x,d.y,d.w,d.h,40);c.stroke();c.setLineDash([])}else{c.fillStyle=T.soft;rr(c,d.x,d.y,d.w,d.h,40);c.fill();
      c.save();rr(c,d.x,d.y,d.w,d.h,40);c.clip();c.fillStyle=T.line;c.globalAlpha=.55;for(let y=d.y+40;y<d.y+d.h;y+=64)for(let x=d.x+40+((y-d.y)/64%2?32:0);x<d.x+d.w;x+=64){c.beginPath();c.arc(x,y,4,0,7);c.fill()}c.restore()}
    if(hint){c.fillStyle=T.mute;c.textAlign='center';c.textBaseline='middle';c.font=`500 ${Math.min(d.w,d.h)*.06}px ${ff('plex')}`;c.fillText('사진, 스티커, 그림으로 꾸며 보세요',d.x+d.w/2,d.y+d.h/2);c.font=`400 ${Math.min(d.w,d.h)*.042}px ${ff('plex')}`;c.fillText('도구를 고른 뒤 이 칸 위에 그리거나 붙이면 돼요',d.x+d.w/2,d.y+d.h/2+Math.min(d.w,d.h)*.09)}}}
function drawCal(c,p,cf){const T=th(cf),L=lay(p,cf),F=ff(cf.font);c.textAlign='left';
  const h=L.head;
  if(p===13){c.fillStyle=T.acc;c.font=`700 ${h.h*.82}px ${F}`;c.textBaseline='alphabetic';const b=h.y+h.h*.8;c.fillText(String(Y),h.x-4,b);const w=c.measureText(String(Y)).width;
    c.fillStyle=T.ink;c.font=`600 ${h.h*.2}px ${F}`;c.fillText('정미년, 붉은 양의 해',h.x+w+40,b-h.h*.3);c.fillStyle=T.mute;c.font=`500 ${h.h*.16}px ${F}`;c.fillText('공휴일은 빨간 날짜',h.x+w+40,b);
    yearGrid(c,L.grid,cf,T,F);return}
  c.fillStyle=T.acc;c.font=`700 ${h.h*.95}px ${F}`;c.textBaseline='alphabetic';const b=h.y+h.h*.86,n=String(p);c.fillText(n,h.x-4,b);const w=c.measureText(n).width;
  c.fillStyle=T.ink;c.font=`700 ${h.h*.25}px ${F}`;try{c.letterSpacing=(h.h*.03)+'px'}catch{}c.fillText(EN[p-1],h.x+w+34,b-h.h*.36);try{c.letterSpacing='0px'}catch{}
  c.fillStyle=T.mute;c.font=`500 ${h.h*.19}px ${F}`;c.fillText(`${Y}년 ${p}월`,h.x+w+34,b);
  monthGrid(c,L.grid,p,cf,T,F)}
function monthGrid(c,g,p,cf,T,F){const s=cf.start,first=(new Date(Y,p-1,1).getDay()-s+7)%7,nd=new Date(Y,p,0).getDate(),rows=Math.ceil((first+nd)/7);
  const hh=Math.min(80,g.h*.075),cw=g.w/7,rh=(g.h-hh)/rows,ns=Math.min(rh*.27,cw*.25),pad=cw*.075;
  c.textBaseline='middle';c.font=`600 ${hh*.48}px ${F}`;
  for(let i=0;i<7;i++){const w=(i+s)%7;c.fillStyle=w===0?T.sun:w===6?T.sat:T.mute;c.fillText(WK[w],g.x+i*cw+pad,g.y+hh/2)}
  c.strokeStyle=T.line;c.lineWidth=3;c.beginPath();for(let r=0;r<=rows;r++){const y=g.y+hh+r*rh;c.moveTo(g.x,y);c.lineTo(g.x+g.w,y)}c.stroke();
  c.lineWidth=2;c.beginPath();for(let i=1;i<7;i++){const x=g.x+i*cw;c.moveTo(x,g.y+hh);c.lineTo(x,g.y+g.h)}c.stroke();
  c.textBaseline='top';
  for(let d=1;d<=nd;d++){const k=first+d-1,cx=g.x+(k%7)*cw,cy=g.y+hh+Math.floor(k/7)*rh,w=new Date(Y,p-1,d).getDay(),ho=HOL[p2(p)+'-'+p2(d)];
    c.fillStyle=ho||w===0?T.sun:w===6?T.sat:T.ink;c.font=`${ho?700:600} ${ns}px ${F}`;c.fillText(String(d),cx+pad,cy+pad*.8);
    const es=ns*.42;
    if(ho){c.font=`500 ${es}px ${F}`;c.fillStyle=T.sun;c.fillText(fit(c,ho,cw-pad*2),cx+pad,cy+pad*.8+ns*1.12)}
    const E=evs(cf,p,d);let by=cy+rh-pad*.5;
    for(let j=E.length-1;j>=0;j--){const t=E[j].t;c.font=`600 ${es}px ${F}`;const tx=fit(c,t,cw-pad*2-es*.6),tw=c.measureText(tx).width;const bh=es*1.45;by-=bh;
      c.save();c.globalAlpha=T.dark?.3:.16;c.fillStyle=T.acc;rr(c,cx+pad*.6,by,tw+es*.8,bh,bh/2);c.fill();c.restore();c.fillStyle=T.dark?T.ink:T.acc;c.textBaseline='middle';c.fillText(tx,cx+pad*.6+es*.4,by+bh/2);c.textBaseline='top';by-=es*.25;if(by<cy+pad+ns*2.2)break}}}
function yearGrid(c,g,cf,T,F){const {W,H}=dim(cf),cols=W>H?4:3,rws=12/cols,gap=56,bw=(g.w-gap*(cols-1))/cols,bh=(g.h-gap*(rws-1))/rws;
  for(let m=1;m<=12;m++){const i=m-1,x=g.x+(i%cols)*(bw+gap),y=g.y+Math.floor(i/cols)*(bh+gap);
    const tH=bh*.15;c.fillStyle=T.acc;c.font=`700 ${tH*.8}px ${F}`;c.textBaseline='alphabetic';c.textAlign='left';c.fillText(m+'월',x,y+tH*.8);
    c.fillStyle=T.mute;c.font=`500 ${tH*.36}px ${F}`;c.textAlign='right';c.fillText(EN[m-1],x+bw,y+tH*.78);
    const s=cf.start,first=(new Date(Y,m-1,1).getDay()-s+7)%7,nd=new Date(Y,m,0).getDate();const cw=bw/7,top=y+tH+bh*.04,rh=(bh-tH-bh*.04)/7,fs=Math.min(rh*.52,cw*.46);
    c.textAlign='center';c.textBaseline='middle';c.font=`600 ${fs*.8}px ${F}`;
    for(let k=0;k<7;k++){const w=(k+s)%7;c.fillStyle=w===0?T.sun:w===6?T.sat:T.mute;c.fillText(WK[w],x+k*cw+cw/2,top+rh/2)}
    for(let d=1;d<=nd;d++){const k=first+d-1,cx=x+(k%7)*cw+cw/2,cy=top+rh*(1.5+Math.floor(k/7)),w=new Date(Y,m-1,d).getDay(),ho=HOL[p2(m)+'-'+p2(d)];
      if(evs(cf,m,d).length){c.save();c.globalAlpha=T.dark?.35:.2;c.fillStyle=T.acc;c.beginPath();c.arc(cx,cy,Math.min(cw,rh)*.46,0,7);c.fill();c.restore()}
      c.fillStyle=ho||w===0?T.sun:w===6?T.sat:T.ink;c.font=`${ho?700:500} ${fs}px ${F}`;c.fillText(String(d),cx,cy)}}
  c.textAlign='left'}

/* ---------- 꾸민 것 그리기 ---------- */
const PC={};const path=k=>PC[k]||(PC[k]=new Path2D(STK[k]||STK.heart));
function shape(c,sh,w,h){if(sh==='circle'){c.beginPath();c.ellipse(0,0,w/2,h/2,0,0,7)}else if(sh==='round')rr(c,-w/2,-h/2,w,h,Math.min(w,h)*.09);else{c.beginPath();c.rect(-w/2,-h/2,w,h)}}
function tmeasure(c,o){c.font=`${o.b?700:500} ${o.fs}px ${ff(o.f)}`;const ls=String(o.s||' ').split('\n');let mw=0;for(const l of ls)mw=Math.max(mw,c.measureText(l||' ').width);o.w=mw+o.fs*.3;o.h=ls.length*o.fs*1.25;return ls}
function drawObj(c,o,prog,cf){
  if(o.k==='pen'){const P=o.pts,n=P.length/2,lim=prog==null?n:Math.max(1,Math.ceil(n*prog));c.save();c.strokeStyle=o.c;c.lineWidth=o.s;c.lineCap='round';c.lineJoin='round';
    if(o.hl){c.globalAlpha=.4;if(!th(cf).dark)c.globalCompositeOperation='multiply'}
    c.beginPath();c.moveTo(P[0],P[1]);if(lim<3){c.lineTo(P[lim*2-2]+.01,P[lim*2-1])}else{for(let i=1;i<lim-1;i++)c.quadraticCurveTo(P[i*2],P[i*2+1],(P[i*2]+P[i*2+2])/2,(P[i*2+1]+P[i*2+3])/2);c.lineTo(P[lim*2-2],P[lim*2-1])}
    c.stroke();c.restore();return}
  c.save();c.translate(o.x,o.y);c.rotate(o.r||0);
  if(prog!=null&&prog<1){const e=Math.min(1,prog*1.4);c.globalAlpha=Math.min(1,prog*2);const k=.6+.4*(1-Math.pow(1-e,3))+Math.sin(e*Math.PI)*.08;c.scale(k,k)}
  if(o.k==='img'){const w=o.w,h=o.h;
    if(o.fr){const b=Math.min(w,h)*.045,bb=o.fr==='pol'?b*3.4:b;c.save();c.shadowColor='rgba(0,0,0,.2)';c.shadowBlur=26;c.shadowOffsetY=8;c.fillStyle='#fff';
      if(o.sh==='circle'){c.beginPath();c.ellipse(0,0,w/2+b,h/2+b,0,0,7)}else rr(c,-w/2-b,-h/2-b,w+2*b,h+b+bb,o.sh==='round'?Math.min(w,h)*.1:6);c.fill();c.restore()}
    c.save();shape(c,o.sh,w,h);c.clip();const im=IM.get(o.src);
    if(im){const iw=im.width,ih=im.height,z=o.z||1,s=Math.max(w/iw,h/ih)*z,dw=iw*s,dh=ih*s;c.drawImage(im,-w/2-(dw-w)*((o.ox||0)+1)/2,-h/2-(dh-h)*((o.oy||0)+1)/2,dw,dh)}
    else{c.fillStyle='#ccc';c.fillRect(-w/2,-h/2,w,h)}c.restore()}
  else if(o.k==='stk'){const s=o.w/256;c.scale(s,s);c.translate(-128,-128);if(o.ol){c.strokeStyle='#fff';c.lineWidth=22;c.lineJoin='round';c.stroke(path(o.ic))}c.fillStyle=o.c;c.fill(path(o.ic))}
  else if(o.k==='txt'){const ls=tmeasure(c,o),lh=o.fs*1.25;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    ls.forEach((l,i)=>{const y=-o.h/2+lh*(i+.5);if(o.ol){c.strokeStyle=o.c==='#ffffff'?'#222326':'#ffffff';c.lineWidth=o.fs*.2;c.strokeText(l,0,y)}c.fillStyle=o.c;c.fillText(l,0,y)})}
  c.restore()}
/* 한 쪽 전체: 배경 → 뒤로 보낸 것 → 달력 → 앞의 것 */
function render(c,p,o={}){const cf=o.cf||cfg,objs=o.objs||pages[p]||[];const vis=o.upto==null?objs:objs.filter(x=>x.n<=o.upto);
  drawBg(c,p,cf,o.hint&&!objs.length);
  for(const x of vis)if(x.back)drawObj(c,x,x.n===o.upto?o.prog:null,cf);
  drawCal(c,p,cf);
  for(const x of vis)if(!x.back)drawObj(c,x,x.n===o.upto?o.prog:null,cf)}

/* ---------- 글꼴 불러오기 ---------- */
const fontLinks=new Set();
function needFonts(){const u=new Set([cfg.font,tfont]);for(const k in pages)for(const o of pages[k])if(o.k==='txt')u.add(o.f);return[...u].filter(k=>FONTS[k]&&FONTS[k].g)}
async function loadFonts(list){list=list||needFonts();const add=list.filter(k=>!fontLinks.has(k));
  if(add.length){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?'+add.map(k=>'family='+FONTS[k].g).join('&')+'&display=swap';document.head.appendChild(l);add.forEach(k=>fontLinks.add(k));await new Promise(r=>{l.onload=r;l.onerror=r;setTimeout(r,4000)})}
  let txt='0123456789'+WK+'년월공휴일은빨간날짜정미붉양의해…'+Object.values(HOL).join('')+(cfg.ev||[]).map(e=>e.t).join('');for(const k in pages)for(const o of pages[k])if(o.k==='txt')txt+=o.s;
  const fams=new Set([cfg.font,...list,'plex']);
  try{await Promise.race([Promise.all([...fams].flatMap(k=>[document.fonts.load(`500 40px ${FONTS[k].f}`,txt),document.fonts.load(`700 40px ${FONTS[k].f}`,txt)])),new Promise(r=>setTimeout(r,5000))])}catch{}
  draw()}
if(document.fonts)document.fonts.addEventListener?.('loadingdone',()=>draw());

/* ---------- 화면 ---------- */
const cv=$('cdCv'),cx=cv.getContext('2d'),stage=$('cdStage');let K=1;
let lastSz='';function sizeStage(){const {W,H}=dim();const bw=stage.clientWidth||600,mob=innerWidth<860;const maxH=mob?1e9:Math.max(480,innerHeight-110);let w=Math.min(bw,maxH*W/H);w=Math.floor(w);const h=Math.round(w*H/W);
  const dpr=Math.min(2.5,devicePixelRatio||1),key=w+'x'+h+'x'+dpr+cfg.orient;if(key===lastSz){draw();return}lastSz=key;cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);K=cv.width/W;draw()}
let rq=0;function draw(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;paint()})}
function paint(){if(play)return;cx.setTransform(K,0,0,K,0,0);render(cx,pg,{hint:true});if(sel&&cur().includes(sel))overlay(cx,sel)}
const U=()=>cv.width/K/(parseFloat(cv.style.width)||cv.width);/* 화면 1px = 몇 단위 */
function corners(o){const c=Math.cos(o.r||0),s=Math.sin(o.r||0),f=(lx,ly)=>({x:o.x+lx*c-ly*s,y:o.y+lx*s+ly*c});return f}
function handles(o){const u=U(),f=corners(o);let rot=f(0,-o.h/2-36*u);if(rot.y<8*u||rot.x<8*u||rot.x>dim().W-8*u)rot=f(0,o.h/2+36*u);return{del:f(-o.w/2,-o.h/2),sc:f(o.w/2,o.h/2),rot}}
function overlay(c,o){const u=U(),f=corners(o),hd=handles(o);c.save();c.lineWidth=2*u;c.strokeStyle='#c4401a';c.setLineDash([8*u,6*u]);const a=f(-o.w/2,-o.h/2),b=f(o.w/2,-o.h/2),d=f(o.w/2,o.h/2),e=f(-o.w/2,o.h/2);
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);c.closePath();c.stroke();c.setLineDash([]);const t=Math.hypot(hd.rot.x-f(0,-o.h/2).x,hd.rot.y-f(0,-o.h/2).y)<Math.hypot(hd.rot.x-f(0,o.h/2).x,hd.rot.y-f(0,o.h/2).y)?f(0,-o.h/2):f(0,o.h/2);c.beginPath();c.moveTo(t.x,t.y);c.lineTo(hd.rot.x,hd.rot.y);c.stroke();
  const dot=(p,fill,r)=>{c.beginPath();c.arc(p.x,p.y,r*u,0,7);c.fillStyle=fill;c.fill();c.lineWidth=2.5*u;c.strokeStyle='#fff';c.stroke()};
  dot(hd.sc,'#c4401a',11);dot(hd.rot,'#c4401a',10);dot(hd.del,'#222326',12);c.strokeStyle='#fff';c.lineWidth=2.4*u;const z=5*u;c.beginPath();c.moveTo(hd.del.x-z,hd.del.y-z);c.lineTo(hd.del.x+z,hd.del.y+z);c.moveTo(hd.del.x+z,hd.del.y-z);c.lineTo(hd.del.x-z,hd.del.y+z);c.stroke();
  if(panMode&&o.k==='img'){c.fillStyle='rgba(196,64,26,.9)';c.font=`600 ${14*u}px ${ff('plex')}`;c.textAlign='center';c.textBaseline='middle';const m=f(0,0);c.fillText('사진을 끌어 위치 맞추기',m.x,m.y)}
  c.restore()}
function pt(e){const r=cv.getBoundingClientRect(),{W,H}=dim();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
function local(o,p){const c=Math.cos(-(o.r||0)),s=Math.sin(-(o.r||0)),dx=p.x-o.x,dy=p.y-o.y;return{x:dx*c-dy*s,y:dx*s+dy*c}}
function hitObj(p){const a=cur(),u=U(),pad=8*u;for(const back of[false,true])for(let i=a.length-1;i>=0;i--){const o=a[i];if(o.k==='pen'||!!o.back!==back)continue;const l=local(o,p);if(Math.abs(l.x)<=o.w/2+pad&&Math.abs(l.y)<=o.h/2+pad)return o}return null}
function hitHandle(o,p){const u=U(),hd=handles(o),r=24*u;for(const k of['del','rot','sc'])if(Math.hypot(p.x-hd[k].x,p.y-hd[k].y)<=r)return k;return null}

/* ---------- 되돌리기 ---------- */
const H_=()=>hist[pg]||(hist[pg]={u:[],r:[]});
const snapStr=()=>JSON.stringify(cur());
let pend=null;
function snap(){pend=snapStr()}
function commit(){if(pend==null)return;if(pend!==snapStr()){const h=H_();h.u.push(pend);if(h.u.length>60)h.u.shift();h.r=[];saveSoon()}pend=null;ui()}
function act(fn){snap();fn();commit();draw()}
function restore(str){pages[pg]=JSON.parse(str);sel=null;saveSoon();draw();ui();loadFonts()}
function undo(){const h=H_();if(!h.u.length)return;h.r.push(snapStr());restore(h.u.pop())}
function redo(){const h=H_();if(!h.r.length)return;h.u.push(snapStr());restore(h.r.pop())}

/* ---------- 입력 ---------- */
let drag=null;
function select(o){sel=o;if(!o)panMode=false;touchMode();ui();draw()}
function addObj(o){o.n=seq++;cur().push(o);return o}
function newText(p){const t=$('cdTxt').value.trim()||'글자를 적어 보세요';const o=addObj({k:'txt',s:t,f:tfont,fs:tfs,c:col,x:p.x,y:p.y,r:0,b:1,ol:0});tmeasure(cx,o);return o}
function newStk(p){const s=Math.round(dim().W*.075);return addObj({k:'stk',ic:stk,c:col,x:p.x,y:p.y,w:s,h:s,r:0})}
function erase(p){const r=size.era/2,a=cur();let ch=false;for(let i=a.length-1;i>=0;i--){const o=a[i];if(o.k!=='pen')continue;const P=o.pts,lim=r+o.s/2;let hit=false;
    for(let j=0;j<P.length-2||j===0;j+=2){const x1=P[j],y1=P[j+1],x2=P[j+2]??x1,y2=P[j+3]??y1,dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy;let t=L2?((p.x-x1)*dx+(p.y-y1)*dy)/L2:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(p.x-x1-t*dx,p.y-y1-t*dy)<=lim){hit=true;break}if(P.length<=2)break}
    if(hit){a.splice(i,1);ch=true}}if(ch)draw()}
cv.addEventListener('pointerdown',e=>{if(play)return;if(e.button>0)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}const p=pt(e);
  if(sel&&cur().includes(sel)){const h=hitHandle(sel,p);if(h==='del'){act(()=>{cur().splice(cur().indexOf(sel),1)});select(null);return}
    if(h){snap();drag={m:h,o:sel,p0:p,w0:sel.w,h0:sel.h,fs0:sel.fs,d0:Math.hypot(p.x-sel.x,p.y-sel.y)};return}}
  if(tool==='pen'||tool==='hl'){snap();const o=addObj({k:'pen',pts:[Math.round(p.x),Math.round(p.y)],c:col,s:tool==='hl'?size.hl:size.pen,hl:tool==='hl'?1:0});drag={m:'pen',o};if(sel)select(null);draw();return}
  if(tool==='era'){snap();drag={m:'era'};erase(p);return}
  const hit=hitObj(p);
  if(tool==='stk'&&!(hit&&hit===sel)){snap();const o=newStk(p);select(o);drag={m:'move',o,p0:p,x0:o.x,y0:o.y};return}
  if(tool==='txt'&&!hit&&sel){select(null);return}
  if(tool==='txt'&&!hit){snap();const o=newText(p);select(o);drag={m:'move',o,p0:p,x0:o.x,y0:o.y};loadFonts();return}
  if(hit){if(hit!==sel)panMode=false;select(hit);snap();drag={m:panMode&&hit.k==='img'?'pan':'move',o:hit,p0:p,x0:hit.x,y0:hit.y,ox0:hit.ox||0,oy0:hit.oy||0};return}
  select(null)});
cv.addEventListener('pointermove',e=>{if(!drag)return;const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];const o=drag.o;
  for(const ev of (evs.length?evs:[e])){const p=pt(ev);
    if(drag.m==='pen'){const P=o.pts,lx=P[P.length-2],ly=P[P.length-1];if(Math.hypot(p.x-lx,p.y-ly)>=2.5){P.push(Math.round(p.x),Math.round(p.y))}}
    else if(drag.m==='era')erase(p);
    else if(drag.m==='move'){o.x=drag.x0+p.x-drag.p0.x;o.y=drag.y0+p.y-drag.p0.y}
    else if(drag.m==='pan'){const im=IM.get(o.src);if(!im)continue;const z=o.z||1,s=Math.max(o.w/im.width,o.h/im.height)*z,ex=im.width*s-o.w,ey=im.height*s-o.h;const l0=local({x:0,y:0,r:o.r},{x:drag.p0.x,y:drag.p0.y}),l1=local({x:0,y:0,r:o.r},p);
      if(ex>1)o.ox=Math.max(-1,Math.min(1,drag.ox0-2*(l1.x-l0.x)/ex));if(ey>1)o.oy=Math.max(-1,Math.min(1,drag.oy0-2*(l1.y-l0.y)/ey))}
    else if(drag.m==='sc'){const k=Math.max(.08,Math.hypot(p.x-o.x,p.y-o.y)/Math.max(1,drag.d0));if(o.k==='txt'){o.fs=Math.max(24,Math.min(900,drag.fs0*k));tmeasure(cx,o)}else{o.w=Math.max(30,drag.w0*k);o.h=Math.max(30,drag.h0*k)}}
    else if(drag.m==='rot'){let a=Math.atan2(p.y-o.y,p.x-o.x)+Math.PI/2;const deg=a*180/Math.PI,sn=Math.round(deg/90)*90;if(Math.abs(deg-sn)<5)a=sn*Math.PI/180;o.r=a}}
  draw()});
function endDrag(){if(!drag)return;const m=drag.m;drag=null;if(m==='pen'||m==='era'){commit();return}commit();ui()}
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('pointerleave',e=>{if(drag&&e.pointerType==='mouse'&&!cv.hasPointerCapture?.(e.pointerId))endDrag()});
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
  else if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();act(()=>cur().splice(cur().indexOf(sel),1));select(null)}});

/* ---------- 사진 ---------- */
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
async function blobToImg(b){try{return await createImageBitmap(b,{imageOrientation:'from-image'})}catch{}return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(b)})}
async function prepPhoto(f){let im=await blobToImg(f);const mx=2400,sc=Math.min(1,mx/Math.max(im.width,im.height));let blob=f;
  if(sc<1||f.size>2.5e6||!/png|jpeg|webp/.test(f.type)){const c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const png=/png/.test(f.type);blob=await new Promise(r=>c.toBlob(r,png?'image/png':'image/jpeg',.9));im=await blobToImg(blob)}
  const id=rid();await put('img:'+id,blob);IM.set(id,im);return{id,im}}
function photoObj(p,id,im){const {W,H}=dim(),L=lay(p),a=pages[p]||[],ar=im.height/im.width;
  if(L.deco&&!a.some(x=>x.k==='img'&&x.fill)){const d=L.deco;return{k:'img',src:id,x:d.x+d.w/2,y:d.y+d.h/2,w:d.w,h:d.h,r:0,sh:'round',fr:'',back:1,fill:1}}
  const w=W*.42,n=a.filter(x=>x.k==='img').length;const c=L.deco?{x:L.deco.x+L.deco.w/2,y:L.deco.y+L.deco.h/2}:{x:W/2,y:H/2};return{k:'img',src:id,x:c.x+n*40,y:c.y+n*40,w,h:w*ar,r:(n%2?1:-1)*.04,sh:'rect',fr:'white'}}
async function addPhotos(files){files=[...files].filter(f=>/^image\//.test(f.type));if(!files.length)return;S.toast('사진을 넣는 중이에요');
  for(const f of files){try{const {id,im}=await prepPhoto(f);act(()=>{const o=photoObj(pg,id,im);addObj(o);sel=o})}catch(err){S.toast('이 사진은 열지 못했어요')}}
  setTool('sel');touchMode();ui();draw();showStage();S.toast('사진을 넣었어요')}
/* 5분 달력: 사진 여러 장을 고르면 1월부터 한 달에 한 장씩 꾸미기 칸에 넣음 */
async function addYear(files){files=[...files].filter(f=>/^image\//.test(f.type)).slice(0,12);if(!files.length)return;S.toast(`사진 ${files.length}장을 1월부터 넣는 중이에요`);busy(true);
  try{if(cfg.lay!=='deco'){cfg.lay='deco';setUI();refit()}
    for(let i=0;i<files.length;i++){const p=i+1;try{const {id,im}=await prepPhoto(files[i]);const keep=pg;pg=p;act(()=>{const a=cur();for(let j=a.length-1;j>=0;j--)if(a[j].k==='img'&&a[j].fill)a.splice(j,1);addObj(photoObj(p,id,im))});pg=keep}catch{}}
    saveSoon();marks();goto(1);sizeStage();S.toast(`${files.length}달에 사진을 넣었어요. 인쇄나 PDF 저장을 누르면 끝이에요`)}finally{busy(false)}}
$('cdYear').onchange=e=>{addYear(e.target.files);e.target.value=''};
/* 휴대폰 배경화면: 지금 쪽을 세로 화면(1080×2340)에 맞춰 저장. 위쪽은 시계 자리로 비움 */
$('cdWall').onclick=async()=>{busy(true,'배경화면을 만드는 중이에요');try{await ready();const c=document.createElement('canvas');c.width=1080;c.height=2340;const x=c.getContext('2d'),T=th();x.fillStyle=T.bg;x.fillRect(0,0,c.width,c.height);
    const pc=pageCanvasSync(pg,1000);const k=Math.min(1000/pc.width,(2340-620)/pc.height),w=pc.width*k,h=pc.height*k;x.drawImage(pc,(1080-w)/2,560,w,h);
    await S.save(await toBlob(c,'image/png'),`calendar-2027-${pg===13?'year':String(pg).padStart(2,'0')}-wallpaper.png`)}finally{busy(false)}};
$('cdFile').onchange=e=>{addPhotos(e.target.files);e.target.value=''};
stage.addEventListener('dragover',e=>{e.preventDefault()});stage.addEventListener('drop',e=>{e.preventDefault();addPhotos(e.dataTransfer.files)});
addEventListener('paste',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;const f=[...(e.clipboardData?.files||[])];if(f.length){e.preventDefault();addPhotos(f)}});

/* ---------- 도구·패널 ---------- */
function setTool(t){tool=t;if(t!=='sel'&&t!=='img')panMode=false;if(sel&&t!=='sel'&&t!==sel.k&&!(t==='img'&&sel.k==='img'))sel=null;for(const b of $('cdTools').querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',String(b.dataset.t===t));
  for(const s of root.querySelectorAll('[data-for]'))s.hidden=!s.dataset.for.split(' ').includes(t);cv.dataset.tool=t;touchMode();ui();draw()}
/* 휴대폰: '선택' 도구에서 아무것도 안 골랐을 땐 종이 위를 쓸어도 화면이 내려가게 */
function touchMode(){cv.style.touchAction=(tool==='sel'||tool==='img')&&!sel?'pan-y pinch-zoom':'none'}
function showStage(){const r=cv.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.5)stage.scrollIntoView({behavior:'smooth',block:'start'})}
$('cdTools').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t){setTool(b.dataset.t);if(b.dataset.t==='img'&&!cur().some(o=>o.k==='img'))$('cdFile').click()}else if(b.dataset.a==='undo')undo();else if(b.dataset.a==='redo')redo()};
function swatches(){const h=SW.map(c=>`<button type="button" class="sw" data-c="${c}" style="--c:${c}" aria-label="색 ${c}"></button>`).join('');$('cdCols').innerHTML=h+`<label class="sw cust" aria-label="다른 색 고르기"><input type="color" id="cdCol" value="${col}"></label>`}
function setCol(c){col=c;for(const b of $('cdCols').querySelectorAll('.sw[data-c]'))b.setAttribute('aria-pressed',String(b.dataset.c===c));$('cdCol').value=c;
  if(sel&&(sel.k==='txt'||sel.k==='stk')&&sel.c!==c&&(tool==='sel'||tool===sel.k)){act(()=>{sel.c=c})}}
$('cdCols').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)setCol(b.dataset.c)});
$('cdCols').addEventListener('input',e=>{if(e.target.id==='cdCol')setCol(e.target.value)});
function range(id,get,set){const el=$(id),out=$(id+'V');el.value=get();if(out)out.textContent=el.value;el.oninput=()=>{set(+el.value);if(out)out.textContent=el.value}}
range('cdPen',()=>size.pen,v=>size.pen=v);range('cdHl',()=>size.hl,v=>size.hl=v);range('cdEra',()=>size.era,v=>size.era=v);
$('cdStk').innerHTML=Object.keys(STK).map(k=>`<button type="button" data-s="${k}" aria-label="${STKN[k]||k}" title="${STKN[k]||k}"><svg viewBox="0 0 256 256"><path d="${STK[k]}"/></svg></button>`).join('');
$('cdStk').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;stk=b.dataset.s;for(const x of $('cdStk').children)x.setAttribute('aria-pressed',String(x===b));
  {act(()=>{const L=lay(pg),c=L.deco?{x:L.deco.x+L.deco.w/2,y:L.deco.y+L.deco.h/2}:{x:dim().W/2,y:dim().H/2};const o=newStk({x:c.x+(Math.random()-.5)*300,y:c.y+(Math.random()-.5)*160});sel=o})}ui();showStage()};
/* 글자 */
const tf=$('cdTf');tf.innerHTML=Object.entries(FONTS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');tf.value=tfont;
let txSnap=false;
$('cdTxt').addEventListener('input',()=>{if(sel&&sel.k==='txt'){if(!txSnap){snap();txSnap=true}sel.s=$('cdTxt').value||' ';tmeasure(cx,sel);draw();clearTimeout(txT);txT=setTimeout(()=>{commit();txSnap=false;loadFonts()},700)}});let txT=0;
tf.onchange=()=>{tfont=tf.value;loadFonts([tfont]);if(sel&&sel.k==='txt')act(()=>{sel.f=tfont;tmeasure(cx,sel)})};
range('cdTs',()=>tfs,v=>{tfs=v;if(sel&&sel.k==='txt'){sel.fs=v;tmeasure(cx,sel);draw();clearTimeout(txT);if(!txSnap){snap();txSnap=true}txT=setTimeout(()=>{commit();txSnap=false},600)}});
$('cdTadd').onclick=()=>{act(()=>{const L=lay(pg),c=L.deco?{x:L.deco.x+L.deco.w/2,y:L.deco.y+L.deco.h/2}:{x:dim().W/2,y:dim().H/2};sel=newText(c)});loadFonts([tfont]);ui();touchMode();showStage()};
/* 선택한 것 */
$('cdSel').onclick=e=>{const b=e.target.closest('button');if(!b||!sel)return;const a=cur(),o=sel,k=b.dataset.k;
  if(k==='del'){act(()=>a.splice(a.indexOf(o),1));select(null);return}
  if(k==='pan'){panMode=!panMode;ui();draw();return}
  act(()=>{if(k==='front'){a.splice(a.indexOf(o),1);o.back=0;a.push(o)}else if(k==='back'){a.splice(a.indexOf(o),1);if(o.back)a.unshift(o);else{o.back=1;a.push(o)}}
    else if(k==='dup'){const c=JSON.parse(JSON.stringify(o));c.x+=60;c.y+=60;addObj(c);sel=c}
    else if(k==='ol'){o.ol=o.ol?0:1}else if(k==='b'){o.b=o.b?0:1;tmeasure(cx,o)}
    else if(b.dataset.sh){o.sh=b.dataset.sh}else if(b.dataset.fr!=null){o.fr=b.dataset.fr}
    else if(k==='fill'){const L=lay(pg),d=L.deco||{x:110,y:110,w:dim().W-220,h:dim().H-220};Object.assign(o,{x:d.x+d.w/2,y:d.y+d.h/2,w:d.w,h:d.h,r:0,ox:0,oy:0,z:1,back:1,fr:'',fill:1})}
    else if(k==='ratio'){const im=IM.get(o.src);if(im)o.h=o.w*im.height/im.width;o.ox=0;o.oy=0}
    else if(k==='rot0')o.r=0});ui()};
$('cdZ').oninput=e=>{if(sel&&sel.k==='img'){if(!txSnap){snap();txSnap=true}sel.z=+e.target.value;draw();clearTimeout(txT);txT=setTimeout(()=>{commit();txSnap=false},500)}};
function ui(){const t=$('cdSel'),o=sel&&cur().includes(sel)?sel:null;t.hidden=!o;
  if(o){t.dataset.k=o.k;$('cdSelT').textContent={img:'고른 사진',stk:'고른 스티커',txt:'고른 글자'}[o.k];
    for(const b of t.querySelectorAll('[data-sh]'))b.setAttribute('aria-pressed',String((o.sh||'rect')===b.dataset.sh));for(const b of t.querySelectorAll('[data-fr]'))b.setAttribute('aria-pressed',String((o.fr||'')===b.dataset.fr));
    t.querySelector('[data-k=pan]').setAttribute('aria-pressed',String(panMode));t.querySelector('[data-k=ol]').setAttribute('aria-pressed',String(!!o.ol));t.querySelector('[data-k=b]').setAttribute('aria-pressed',String(!!o.b));
    $('cdZ').value=o.z||1;
    if(o.k==='txt'&&document.activeElement!==$('cdTxt')){$('cdTxt').value=o.s;tf.value=o.f;$('cdTs').value=Math.round(o.fs);$('cdTsV').textContent=Math.round(o.fs)}}
  const h=H_();$('cdTools').querySelector('[data-a=undo]').disabled=!h.u.length;$('cdTools').querySelector('[data-a=redo]').disabled=!h.r.length;
  $('cdReplay').disabled=!cur().length}

/* ---------- 쪽 고르기 ---------- */
function tabs(){$('cdTabs').innerHTML=[...Array(12)].map((_,i)=>`<button type="button" role="tab" data-p="${i+1}">${i+1}월</button>`).join('')+`<button type="button" role="tab" data-p="13">1년 한 장</button>`;marks()}
function marks(){for(const b of $('cdTabs').children){const p=+b.dataset.p;b.setAttribute('aria-selected',String(p===pg));b.classList.toggle('has',!!(pages[p]&&pages[p].length))}}
$('cdTabs').onclick=e=>{const b=e.target.closest('[data-p]');if(!b||play)return;goto(+b.dataset.p)};
function goto(p){pg=p;sel=null;panMode=false;marks();ui();draw();const b=$('cdTabs').querySelector(`[data-p="${p}"]`);b?.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}

/* ---------- 달력 설정 ---------- */
$('cdThemes').innerHTML=Object.entries(THEMES).map(([k,t])=>`<button type="button" data-th="${k}" style="--a:${t.acc};--b:${t.bg};--s:${t.soft}"><i></i>${t.n}</button>`).join('');
$('cdThemes').onclick=e=>{const b=e.target.closest('[data-th]');if(!b)return;cfg.theme=b.dataset.th;cfg.acc='';setUI();saveSoon();draw()};
$('cdAcc').oninput=e=>{cfg.acc=e.target.value;saveSoon();draw()};
$('cdAccReset').onclick=()=>{cfg.acc='';setUI();saveSoon();draw()};
function segc(id,attr,key,after){$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset[attr];const old=cfg[key];cfg[key]=key==='start'?+v:v;if(after)after(old);setUI();saveSoon();sizeStage()}}
segc('cdOr','o','orient',old=>{if(old===cfg.orient)return;/* 방향을 바꾸면 꾸민 것 자리를 새 종이 비율에 맞게 옮김 */const a=old==='p'?{W:2100,H:2970}:{W:2970,H:2100},b=dim();
  for(const k in pages)for(const o of pages[k]){if(o.k==='pen'){for(let i=0;i<o.pts.length;i+=2){o.pts[i]=Math.round(o.pts[i]*b.W/a.W);o.pts[i+1]=Math.round(o.pts[i+1]*b.H/a.H)}}else{o.x=o.x*b.W/a.W;o.y=o.y*b.H/a.H;
    }}refit();for(const k in hist)delete hist[k]});
/* 꾸미기 칸을 채운 사진은 종이·배치를 바꿔도 새 꾸미기 칸에 다시 맞춤(달력만 크게면 위쪽 머리 칸 오른편에 작게) */
function refit(){for(const k in pages){const L=lay(+k);for(const o of pages[k]){if(!(o.k==='img'&&o.fill))continue;
  if(L.deco){const d=L.deco;Object.assign(o,{x:d.x+d.w/2,y:d.y+d.h/2,w:d.w,h:d.h,r:0,back:1})}else{const h=L.head,w=h.h*1.9;Object.assign(o,{x:h.x+h.w-w/2,y:h.y+h.h/2,w,h:h.h,r:0,back:0})}}}}
segc('cdLay','l','lay',()=>{refit();for(const k in hist)delete hist[k]});segc('cdSt','s','start');
$('cdFont').innerHTML=tf.innerHTML;$('cdFont').onchange=e=>{cfg.font=e.target.value;saveSoon();loadFonts()};
function setUI(){for(const b of $('cdThemes').children)b.setAttribute('aria-pressed',String(b.dataset.th===cfg.theme));$('cdAcc').value=th().acc;
  for(const [id,attr,key] of[['cdOr','o','orient'],['cdLay','l','lay'],['cdSt','s','start']])for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset[attr]===String(cfg[key])));
  $('cdFont').value=cfg.font;evList()}
/* 기념일 */
function evList(){const a=(cfg.ev||[]).slice().sort((x,y)=>x.m-y.m||x.d-y.d);$('cdEvL').innerHTML=a.length?a.map(e=>`<li><span>${e.m}월 ${e.d}일</span><b></b><button type="button" class="x" data-i="${cfg.ev.indexOf(e)}" aria-label="지우기">지우기</button></li>`).join(''):'<li class="none">아직 없어요. 생일, 결혼기념일, 시험일 같은 날을 넣어 보세요.</li>';
  [...$('cdEvL').querySelectorAll('li b')].forEach((el,i)=>el.textContent=a[i].t)}
$('cdEvAdd').onclick=()=>{const dv=$('cdEvD').value,t=$('cdEvT').value.trim();if(!dv||!t){S.toast('날짜와 이름을 넣어 주세요');return}const [y,m,d]=dv.split('-').map(Number);
  cfg.ev.push({m,d,t:t.slice(0,20)});$('cdEvT').value='';evList();saveSoon();loadFonts();if(pg!==m&&pg!==13)goto(m);S.toast(`${m}월 ${d}일에 넣었어요`)};
$('cdEvT').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('cdEvAdd').click()}});
$('cdEvL').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;cfg.ev.splice(+b.dataset.i,1);evList();saveSoon();draw()};
/* 이 달 지우기, 전체 처음부터 */
let wipeArm=0;
$('cdClear').onclick=()=>{if(!cur().length)return;act(()=>{pages[pg]=[]});sel=null;ui();S.toast('이 쪽을 비웠어요. 되돌리기로 살릴 수 있어요')};
$('cdWipe').onclick=async e=>{const b=e.currentTarget;if(!wipeArm){wipeArm=1;b.textContent='한 번 더 누르면 모두 지워져요';setTimeout(()=>{wipeArm=0;b.textContent='처음부터 다시'},4000);return}
  wipeArm=0;b.textContent='처음부터 다시';pages={};for(const k in hist)delete hist[k];cfg.ev=[];sel=null;const ks=await keys();for(const k of ks)if(String(k).startsWith('img:'))await del(k);IM.clear();setUI();saveSoon();ui();draw();S.toast('모두 지웠어요')};

/* ---------- 저장·인쇄 ---------- */
/* 꾸미지 않은 달은 빈 꾸미기 칸 없이 '달력만 크게'로 내보냄 */
const outCf=p=>(!(pages[p]&&pages[p].length)&&cfg.lay==='deco')?Object.assign({},cfg,{lay:'full'}):cfg;
function pageCanvasSync(p,px){const {W,H}=dim(),c=document.createElement('canvas');c.width=px;c.height=Math.round(px*H/W);const x=c.getContext('2d');x.setTransform(c.width/W,0,0,c.width/W,0,0);render(x,p,{cf:outCf(p)});return c}
async function pageCanvas(p,px){return pageCanvasSync(p,px)}
const DPI=200,pxW=()=>Math.round((cfg.orient==='p'?210:297)/25.4*DPI);
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
function busy(on,msg){root.classList.toggle('busy',on);if(msg)S.toast(msg)}
async function ready(){await loadFonts();if(document.fonts)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))])}
const order=()=>[1,2,3,4,5,6,7,8,9,10,11,12,13];
$('cdPng').onclick=async()=>{busy(true,'그림 파일을 만드는 중이에요');try{await ready();const c=await pageCanvas(pg,pxW());await S.save(await toBlob(c,'image/png'),`calendar-2027-${pg===13?'year':String(pg).padStart(2,'0')}.png`)}finally{busy(false)}};
let pdfP=null;const pdflib=()=>pdfP||(pdfP=new Promise((ok,no)=>{if(window.PDFLib)return ok(window.PDFLib);const s=document.createElement('script');s.src=BASE+'pdf-lib.min.js';s.onload=()=>ok(window.PDFLib);s.onerror=()=>{pdfP=null;no()};document.head.appendChild(s)}));
$('cdPdf').onclick=async()=>{busy(true,'PDF를 만드는 중이에요. 13쪽이라 조금 걸려요');try{await ready();const L=await pdflib(),doc=await L.PDFDocument.create();const pw=cfg.orient==='p'?595.28:841.89,ph=cfg.orient==='p'?841.89:595.28;
    for(const p of order()){const c=await pageCanvas(p,pxW());const j=await doc.embedJpg(await (await toBlob(c,'image/jpeg',.9)).arrayBuffer());const pa=doc.addPage([pw,ph]);pa.drawImage(j,{x:0,y:0,width:pw,height:ph});await new Promise(r=>setTimeout(r))}
    doc.setTitle('2027년 달력');doc.setCreator('찰떡도구 tteokdogu.com');await S.save(new Blob([await doc.save()],{type:'application/pdf'}),'calendar-2027-diy.pdf')}catch(e){S.toast('PDF를 만들지 못했어요. 인쇄 창에서 PDF로 저장해 보세요')}finally{busy(false)}};
let prtUrls=[],prtReady=false;
function prtStyle(){$('prtPage').textContent=`@page{size:A4 ${cfg.orient==='p'?'portrait':'landscape'};margin:0}#prt img{width:${cfg.orient==='p'?'209.5mm':'296.5mm'};height:${cfg.orient==='p'?'296.5mm':'209.5mm'}}`}
function prtClear(){const box=$('prt');if(box)box.innerHTML='';prtUrls.forEach(u=>URL.revokeObjectURL(u));prtUrls=[];prtReady=false}
async function doPrint(list){busy(true,'인쇄할 쪽을 준비하는 중이에요');try{await ready();prtClear();const box=$('prt');
    for(const p of list){const c=pageCanvasSync(p,Math.round(pxW()*.85));const u=URL.createObjectURL(await toBlob(c,'image/jpeg',.92));prtUrls.push(u);const i=new Image();i.src=u;i.alt='';box.appendChild(i);await new Promise(r=>setTimeout(r))}
    await Promise.all([...box.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0));
    prtStyle();prtReady=true;busy(false);print()}catch{busy(false);S.toast('인쇄 준비에 실패했어요')}}
/* 브라우저 메뉴나 Ctrl+P로 인쇄해도 달력 13쪽이 나오게 바로 그려 넣음 */
addEventListener('beforeprint',()=>{if(prtReady)return;const box=$('prt');box.innerHTML='';for(const p of order()){const i=new Image();i.alt='';i.src=pageCanvasSync(p,Math.round(pxW()*.7)).toDataURL('image/jpeg',.9);box.appendChild(i)}prtStyle()});
addEventListener('afterprint',()=>setTimeout(prtClear,500));
$('cdPrint').onclick=()=>doPrint(order());$('cdPrint1').onclick=()=>doPrint([pg]);
const pr=$('pr');if(pr)pr.onclick=()=>doPrint(order());

/* ---------- 그리는 과정 다시 보기 (+ 영상 저장) ---------- */
function timeline(objs){const a=objs.slice().sort((x,y)=>x.n-y.n);let t=0;const seg=a.map(o=>{const d=o.k==='pen'?Math.max(220,Math.min(2200,o.pts.length/2*14)):o.k==='img'?700:420;const s={o,t0:t,d};t+=d+60;return s});
  const k=t>16000?16000/t:1;for(const s of seg){s.t0*=k;s.d*=k}return{seg,T:t*k}}
function mark(c){c.setTransform(1,0,0,1,0,0);const h=c.canvas.height,w=c.canvas.width,f=Math.round(w*.026);c.font=`600 ${f}px ${ff('plex')}`;const t='찰떡도구 tteokdogu.com 달력 DIY';const tw=c.measureText(t).width;
  c.fillStyle='rgba(20,21,24,.72)';rr(c,w-tw-f*2.2,h-f*2.6,tw+f*1.4,f*1.9,f*.6);c.fill();c.fillStyle='#fff';c.textAlign='left';c.textBaseline='middle';c.fillText(t,w-tw-f*1.5,h-f*1.65)}
function stopPlay(){if(!play)return;play.stop=true}
async function replay(p,objs,o={}){if(play)return;objs=objs||pages[p]||[];if(!objs.length){S.toast('아직 그린 게 없어요');return}
  if(p!==pg){pg=p;marks()}sel=null;ui();const tl=timeline(objs);const st={stop:false,running:true};play=st;root.classList.add('playing');$('cdPlayBar').hidden=false;$('cdPlayMsg').textContent=o.msg||'그리는 과정을 다시 보는 중이에요';$('cdTake').hidden=!o.take;
  let rec=null,rc=null,rx=null,chunks=[];
  if(o.record){const {W,H}=dim();rc=document.createElement('canvas');rc.width=1080;rc.height=Math.round(1080*H/W/2)*2;rx=rc.getContext('2d');
    const types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
    if(!mt||!rc.captureStream){S.toast('이 브라우저는 영상 저장을 못 해요. 크롬이나 사파리 최신판에서 해 보세요');o.record=false}
    else{const sm=rc.captureStream(30);rec=new MediaRecorder(sm,{mimeType:mt,videoBitsPerSecond:6e6});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.start(200);rec.mt=mt}}
  await ready();const t0=performance.now()+(o.record?400:0),end=tl.T+1400;
  await new Promise(done=>{function fr(){const t=performance.now()-t0;if(st.stop){done();return}
      let upto=-1,prog=1;for(const s of tl.seg){if(t>=s.t0){upto=s.o.n;prog=Math.min(1,(t-s.t0)/s.d)}}
      const draw1=(c,k)=>{c.setTransform(k,0,0,k,0,0);render(c,p,{objs,upto:t<0?-1:upto,prog,cf:o.cf})};
      draw1(cx,K);if(rx){draw1(rx,rc.width/dim().W);mark(rx)}
      if(t>=end){done();return}requestAnimationFrame(fr)}requestAnimationFrame(fr)});
  st.running=false;
  if(rec){await new Promise(r=>{rec.onstop=r;rec.stop()});if(!st.stop){const ext=/mp4/.test(rec.mt)?'mp4':'webm';await S.save(new Blob(chunks,{type:rec.mt.split(';')[0]}),`calendar-2027-${p===13?'year':String(p).padStart(2,'0')}-drawing.${ext}`);S.toast('영상을 저장했어요')}}
  if(!o.keep||st.stop)endPlay()}
function endPlay(){play=null;root.classList.remove('playing');$('cdPlayBar').hidden=true;exView=null;draw();ui()}
$('cdReplay').onclick=()=>replay(pg);$('cdVideo').onclick=()=>{if(!cur().length){S.toast('먼저 이 쪽을 꾸며 주세요');return}replay(pg,null,{record:true,msg:'영상으로 저장하는 중이에요. 끝날 때까지 기다려 주세요'})};
$('cdStop').onclick=()=>{if(play&&play.running)stopPlay();else endPlay()};

/* ---------- 예시 달력 ---------- */
let EX=null,exView=null;
const exP=()=>EX?Promise.resolve(EX):new Promise((ok,no)=>{const s=document.createElement('script');s.src=root.dataset.ex;s.onload=()=>ok(EX=window.CALDIY_EX||[]);s.onerror=no;document.head.appendChild(s)});
const exCf=e=>Object.assign({},cfg,{theme:e.theme,acc:'',orient:'p',lay:'deco',font:cfg.font,ev:[]});
/* 예시는 세로·꾸미기 칸 기준(2100×2970)이라, 지금 설정의 꾸미기 칸에 맞춰 크기와 자리를 옮김 */
function fitEx(e){const src={x:110,y:110,w:1880,h:1188},L=lay(e.m),{W,H}=dim(),d=L.deco||{x:110,y:110,w:W-220,h:Math.round((H-220)*.4)};const s=Math.min(d.w/src.w,d.h/src.h),ox=d.x+(d.w-src.w*s)/2,oy=d.y+(d.h-src.h*s)/2;
  return JSON.parse(JSON.stringify(e.objs)).map(o=>{if(o.k==='pen'){o.pts=o.pts.map((v,i)=>Math.round(i%2?oy+(v-src.y)*s:ox+(v-src.x)*s));o.s*=s}else{o.x=ox+(o.x-src.x)*s;o.y=oy+(o.y-src.y)*s;if(o.w)o.w*=s;if(o.h)o.h*=s;if(o.fs)o.fs*=s}return o})}
async function gallery(){const box=$('cdEx');if(!box)return;let ex;try{ex=await exP()}catch{box.innerHTML='';return}
  box.innerHTML=ex.map((e,i)=>`<figure class="exc"><canvas data-i="${i}" width="630" height="891" aria-label="${e.title} 예시"></canvas><figcaption><b>${e.title}</b><span>${e.m}월</span></figcaption><div class="exb"><button type="button" class="btn" data-play="${i}"><svg class="i"><use href="${BASE}icons.svg#i-play"/></svg>그리는 과정 보기</button><button type="button" class="btn" data-take="${i}">내 달력에 가져오기</button></div></figure>`).join('');
  await loadFonts([...new Set(ex.flatMap(e=>e.objs.filter(o=>o.k==='txt').map(o=>o.f)))]);
  for(const c of box.querySelectorAll('canvas')){const e=ex[+c.dataset.i],x=c.getContext('2d'),cf=exCf(e);x.setTransform(c.width/2100,0,0,c.width/2100,0,0);render(x,e.m,{cf,objs:e.objs})}}
async function takeEx(i){const e=(await exP())[i];const objs=fitEx(e);pg=e.m;marks();act(()=>{for(const o of objs){o.n=seq++;pages[pg].push(o)}});ui();draw();loadFonts();endPlay();
  root.scrollIntoView({behavior:'smooth',block:'start'});S.toast(`${e.m}월에 넣었어요. 고치거나 지워도 돼요`)}
$('cdEx')?.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(play&&play.running)return;if(play)endPlay();
  if(b.dataset.play!=null){const i=+b.dataset.play,ex=(await exP())[i];root.scrollIntoView({behavior:'smooth',block:'start'});exView=i;await new Promise(r=>setTimeout(r,450));
    replay(ex.m,fitEx(ex),{msg:`예시 "${ex.title}" 그리는 과정이에요`,take:true,keep:true,cf:Object.assign({},cfg,{theme:ex.theme,acc:''})})}
  else if(b.dataset.take!=null)takeEx(+b.dataset.take)});
$('cdTake').onclick=()=>{if(exView!=null){const i=exView;stopPlay();takeEx(i)}};

/* ---------- 시작 ---------- */
async function boot(){document.body.appendChild($('cdPlayBar'));swatches();setCol(col);tabs();
  const st=await get('state');if(st&&st.cfg){cfg=Object.assign(cfg,st.cfg);pages=st.pages||{};seq=st.seq||1;
    const ids=new Set();for(const k in pages)for(const o of pages[k])if(o.k==='img')ids.add(o.src);
    for(const id of ids){const b=await get('img:'+id);if(b)try{IM.set(id,await blobToImg(b))}catch{}}
    const ks=await keys();for(const k of ks)if(String(k).startsWith('img:')&&!ids.has(String(k).slice(4)))del(k)}
  else{cfg.start=+((window.Site&&Site.store.get('cl_s','0'))||0)}
  setUI();setTool(matchMedia('(pointer:coarse)').matches?'sel':'pen');$('cdStk').children[0].setAttribute('aria-pressed','true');goto(pg);sizeStage();loadFonts();
  new ResizeObserver(()=>sizeStage()).observe(stage);
  const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();gallery()}},{rootMargin:'300px'});if($('cdEx'))io.observe($('cdEx'))}
boot();
window.CALDIY={replay,render,pages:()=>pages,cfg:()=>cfg};
})();
