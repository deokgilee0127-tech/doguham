// 2026-12-22: 12/13에 내린 다국어판(/en/ 등 7개 언어)은 한국어판과 내용이 달라 옮길 곳이 없어서
// 410(완전히 없어짐)으로 답한다. 404보다 검색 결과에서 빨리 빠진다. _routes.json이 이 경로에만 함수를 돌린다.
const GONE = /^\/(en|ja|zh-tw|es|pt|de|fr|minecraft)(\/.*)?$/;
const BODY = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>없어진 페이지 | 찰떡도구</title></head><body style="font-family:sans-serif;max-width:560px;margin:80px auto;padding:0 20px;line-height:1.7"><h1>이 페이지는 정리돼서 없어졌어요</h1><p>찰떡도구는 지금 한국어 도구와 가이드만 운영해요.</p><p><a href="/">찰떡도구 홈으로 가기</a></p></body></html>';
export async function onRequest(ctx) {
  const p = new URL(ctx.request.url).pathname;
  if (GONE.test(p)) {
    // 일부만 다시 연 페이지(build.py INTL_PICK)는 파일이 있으니 그대로 보여 주고, 파일이 없는 주소만 410
    const res = await ctx.next();
    if (res.status !== 404) return res;
    return new Response(BODY, { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'public, max-age=3600' } });
  }
  return ctx.next();
}
