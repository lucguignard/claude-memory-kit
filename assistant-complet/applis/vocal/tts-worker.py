#!/usr/bin/python3
# Synthèse edge-tts gardée ouverte : une ligne JSON {id,text,voice,file} en entrée, {id,ok} en sortie.
# Délai court par essai (le service a des pics à 7 s), trois essais.
import sys, json, asyncio, edge_tts
async def synth(j):
    err = ''
    for a in range(3):
        try:
            async def go():
                with open(j['file'], 'wb') as f:
                    async for c in edge_tts.Communicate(j['text'], j['voice'], rate='+6%').stream():
                        if c['type'] == 'audio': f.write(c['data'])
            await asyncio.wait_for(go(), (3 if a < 2 else 8) + len(j['text']) / 80)
            return {'id': j['id'], 'ok': True, 'essai': a + 1}
        except Exception as e:
            err = repr(e)[:150]
    return {'id': j['id'], 'ok': False, 'err': err}
async def main():
    loop = asyncio.get_running_loop()
    while True:
        l = await loop.run_in_executor(None, sys.stdin.readline)
        if not l: break
        try: j = json.loads(l)
        except Exception: continue
        print(json.dumps(await synth(j)), flush=True)
asyncio.run(main())
