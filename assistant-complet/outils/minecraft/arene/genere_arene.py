#!/usr/bin/env python3
"""Écrit le datapack DUEL (duel 1v1) dans le monde arene."""
import json, os, pathlib
import decor_arene

ROOT = pathlib.Path(os.environ.get("ARENE_ROOT") or os.path.expanduser("~/Assistant/outils/minecraft/server/arene/datapacks/duel"))
F = ROOT / "data/duel/function"
F.mkdir(parents=True, exist_ok=True)
tags = ROOT / "data/minecraft/tags/function"
tags.mkdir(parents=True, exist_ok=True)

(ROOT / "pack.mcmeta").write_text(json.dumps(
    {"pack": {"description": "DUEL - duel 1v1", "min_format": 121, "max_format": 121}}))
(tags / "load.json").write_text(json.dumps({"values": ["duel:load"]}))
(tags / "tick.json").write_text(json.dumps({"values": ["duel:tick"]}))

BELOW_ARENA = "x=-1000,y=-200,z=-1000,dx=2000,dy=285,dz=2000"  # y < 85 : tombé de l'arène
DALLE_R = "x=-3,y=131,z=-1,dx=1,dy=1,dz=2"
DALLE_B = "x=2,y=131,z=-1,dx=1,dy=1,dz=2"
BELOW_LOBBY = "x=-1000,y=-200,z=-1000,dx=2000,dy=320,dz=2000"  # y < 120

def son(nom, volume=1, hauteur=1):   # joué à l'oreille de chacun, où qu'il soit
    return f"execute as @a at @s run playsound minecraft:{nom} master @s ~ ~ ~ {volume} {hauteur}"
def fusee(x, y, z, c1, c2, forme="large_ball"):
    return (f'summon firework_rocket {x} {y} {z} {{LifeTime:22,FireworksItem:{{id:"minecraft:firework_rocket",count:1,components:{{"minecraft:fireworks":'
            f'{{flight_duration:1,explosions:[{{shape:"{forme}",colors:[I;{c1}],fade_colors:[I;{c2}],has_trail:1b,has_twinkle:1b}}]}}}}}}}}')
OR, ROUGE, BLEU, VERT, BLANC, VIOLET = 16766720, 14294301, 3368703, 3000390, 16777215, 11023830

fichiers = {
"load": """
scoreboard objectives add ch_var dummy
scoreboard objectives add ch_morts deathCount
scoreboard objectives add ch_parti minecraft.custom:minecraft.leave_game
scoreboard objectives add ch_manches dummy {text:"Manches",color:"gold",bold:true}
scoreboard objectives setdisplay sidebar ch_manches
gamerule minecraft:immediate_respawn true
gamerule minecraft:respawn_radius 0
gamerule minecraft:keep_inventory true
gamerule minecraft:natural_health_regeneration false
gamerule minecraft:advance_time false
gamerule minecraft:spawn_mobs false
gamerule minecraft:show_advancement_messages false
scoreboard players set #etat ch_var 0
scoreboard players set #btn ch_var 0
gamerule minecraft:random_tick_speed 0
gamerule minecraft:advance_weather false
weather clear
forceload add -72 -72 72 72
schedule function duel:build 60t
""",

"tick": f"""
execute as @a[scores={{ch_parti=1..}}] run function duel:rejoint
execute if score #etat ch_var matches 0 run function duel:etat_lobby
execute unless score #etat ch_var matches 2 run effect give @a resistance 2 255 true
execute unless score #etat ch_var matches 2 run effect give @a saturation 2 10 true
execute if score #etat ch_var matches 1..3 run gamemode spectator @a[tag=!combat,gamemode=!spectator]
execute if score #etat ch_var matches 1..3 store result score #nb ch_var if entity @a[tag=combat]
execute if score #etat ch_var matches 1..3 unless score #nb ch_var matches 2 run function duel:annule
execute if score #etat ch_var matches 1 run function duel:etat_compte
execute if score #etat ch_var matches 2 run kill @a[tag=combat,{BELOW_ARENA}]
execute if score #etat ch_var matches 2 if entity @a[tag=j1,scores={{ch_morts=1..}}] run function duel:gagne_j2
execute if score #etat ch_var matches 2 if entity @a[tag=j2,scores={{ch_morts=1..}}] run function duel:gagne_j1
execute if score #etat ch_var matches 2 run function duel:regen
execute if score #etat ch_var matches 3 run function duel:etat_pause
""",

"rejoint": """
scoreboard players reset @s ch_parti
tag @s remove combat
tag @s remove j1
tag @s remove j2
clear @s
tp @s 0 131 0
execute unless score #etat ch_var matches 0 run tp @s 0 112 -18 0 30
""",

"etat_lobby": f"""
gamemode adventure @a[gamemode=spectator]
tp @a[{BELOW_LOBBY}] 0 131 0
execute store result score #nb_r ch_var if entity @a[{DALLE_R}]
execute store result score #nb_b ch_var if entity @a[{DALLE_B}]
execute unless score #nb_r ch_var matches 1 unless score #nb_b ch_var matches 1 run title @a actionbar {{text:"Un combattant sur la dalle rouge, un sur la bleue, puis bouton doré. Les autres regardent.",color:"yellow"}}
execute if score #nb_r ch_var matches 1 unless score #nb_b ch_var matches 1 run title @a actionbar [{{selector:"@a[{DALLE_R}]",color:"red",bold:true}},{{text:" attend un adversaire sur la dalle bleue",color:"yellow",bold:false}}]
execute if score #nb_b ch_var matches 1 unless score #nb_r ch_var matches 1 run title @a actionbar [{{selector:"@a[{DALLE_B}]",color:"blue",bold:true}},{{text:" attend un adversaire sur la dalle rouge",color:"yellow",bold:false}}]
execute if score #nb_r ch_var matches 1 if score #nb_b ch_var matches 1 run title @a actionbar [{{selector:"@a[{DALLE_R}]",color:"red",bold:true}},{{text:"  contre  ",color:"gold"}},{{selector:"@a[{DALLE_B}]",color:"blue"}},{{text:" : bouton doré pour lancer !",color:"yellow",bold:false}}]
scoreboard players add #anim ch_var 1
execute if score #anim ch_var matches 10.. run function duel:dalles
execute if block 0 131 3 stone_button[powered=true] if score #btn ch_var matches 0 run function duel:depart
execute if block 0 131 3 stone_button[powered=true] run scoreboard players set #btn ch_var 1
execute if block 0 131 3 stone_button[powered=false] run scoreboard players set #btn ch_var 0
""",

"dalles": """
scoreboard players set #anim ch_var 0
particle dust{color:[1.0,0.2,0.15],scale:1.4} -2.0 131.3 0.5 0.6 0.3 0.9 0 8
particle dust{color:[0.25,0.45,1.0],scale:1.4} 3.0 131.3 0.5 0.6 0.3 0.9 0 8
particle minecraft:end_rod 0.5 131.4 3.5 0.15 0.2 0.15 0.01 1
""",

"feux": "\n".join([
    "scoreboard players remove #feux ch_var 1",
    "execute if score #etat ch_var matches 0 if score #feux ch_var matches 0.. run function duel:salve",
    "execute if score #etat ch_var matches 0 if score #feux ch_var matches 1.. run schedule function duel:feux 14t"]),

"salve": "\n".join([
    "scoreboard players operation #pair ch_var = #feux ch_var",
    "scoreboard players set #deux ch_var 2",
    "scoreboard players operation #pair ch_var %= #deux ch_var"] +
    ["execute if score #pair ch_var matches 0 run " + fusee(x, 128, z, c, OR) for x, z, c in ((18, 9, ROUGE), (-18, 9, BLEU), (0, -20, VERT))] +
    ["execute if score #pair ch_var matches 1 run " + fusee(x, 128, z, f"{OR},{c}", BLANC, "star") for x, z, c in ((18, -9, VIOLET), (-18, -9, OR), (0, 20, BLANC))]),

"depart": f"""
execute store result score #nb_r ch_var if entity @a[{DALLE_R}]
execute store result score #nb_b ch_var if entity @a[{DALLE_B}]
scoreboard players set #ok ch_var 0
execute if score #nb_r ch_var matches 1 if score #nb_b ch_var matches 1 run scoreboard players set #ok ch_var 1
execute if score #ok ch_var matches 1 run function duel:lancer
execute if score #ok ch_var matches 0 run tellraw @a {{text:"Il faut exactement un joueur sur la dalle rouge et un sur la bleue.",color:"red"}}
""",

"lancer": f"""
scoreboard players reset * ch_manches
tag @a remove combat
tag @a remove j1
tag @a remove j2
tag @a[{DALLE_R},limit=1] add j1
tag @a[{DALLE_B},limit=1] add j2
tag @a[tag=j1] add combat
tag @a[tag=j2] add combat
scoreboard players set @a[tag=combat] ch_manches 0
tp @a[tag=!combat] 0 112 -18 0 30
tellraw @a {{text:"Duel lancé : 2 manches gagnantes. Les autres joueurs sont spectateurs.",color:"gold"}}
function duel:manche
""",

"manche": """
time set noon
kill @e[type=item]
kill @e[type=arrow]
execute as @a[tag=combat] run function duel:kit
tp @a[tag=j1] -16.5 101 0.5 -90 0
tp @a[tag=j2] 17.5 101 0.5 90 0
scoreboard players set @a ch_morts 0
scoreboard players set #compte ch_var 60
scoreboard players set #etat ch_var 1
title @a subtitle [{selector:"@a[tag=j1]",color:"red"},{text:"  contre  ",color:"gold"},{selector:"@a[tag=j2]",color:"blue"}]
execute if entity @a[tag=j1,scores={ch_manches=1}] if entity @a[tag=j2,scores={ch_manches=1}] run title @a subtitle {text:"Manche décisive",color:"gold",bold:true}
""",

"kit": """
clear @s
effect clear @s
gamemode adventure @s
item replace entity @s armor.head with iron_helmet
item replace entity @s armor.chest with iron_chestplate
item replace entity @s armor.legs with iron_leggings
item replace entity @s armor.feet with iron_boots
give @s iron_sword
give @s bow
give @s arrow 32
give @s cooked_beef 16
effect give @s instant_health 1 10 true
effect give @s saturation 1 10 true
""",

"etat_compte": f"""
tp @a[tag=j1] -16.5 101 0.5 -90 0
tp @a[tag=j2] 17.5 101 0.5 90 0
execute if score #compte ch_var matches 60 run title @a title {{text:"3",color:"yellow"}}
execute if score #compte ch_var matches 60 run function duel:bip_60
execute if score #compte ch_var matches 40 run title @a title {{text:"2",color:"gold"}}
execute if score #compte ch_var matches 40 run function duel:bip_40
execute if score #compte ch_var matches 20 run title @a title {{text:"1",color:"red"}}
execute if score #compte ch_var matches 20 run function duel:bip_20
scoreboard players remove #compte ch_var 1
execute if score #compte ch_var matches ..0 run function duel:combat
""",

"bip_60": son("block.note_block.bell", 1, 0.7) + """
particle minecraft:flame -16.5 101.2 0.5 1.4 0.1 1.4 0.02 40
particle minecraft:soul_fire_flame 17.5 101.2 0.5 1.4 0.1 1.4 0.02 40
""",

"bip_40": son("block.note_block.bell", 1, 0.85) + """
particle minecraft:flame -16.5 101.2 0.5 1.4 0.1 1.4 0.02 40
particle minecraft:soul_fire_flame 17.5 101.2 0.5 1.4 0.1 1.4 0.02 40
""",

"bip_20": son("block.note_block.bell", 1, 1) + """
particle minecraft:flame -16.5 101.2 0.5 1.4 0.1 1.4 0.02 40
particle minecraft:soul_fire_flame 17.5 101.2 0.5 1.4 0.1 1.4 0.02 40
""",

"combat": """
effect clear @a[tag=combat] resistance
effect clear @a[tag=combat] saturation
scoreboard players set @a ch_morts 0
scoreboard players set #regen ch_var 0
scoreboard players set #etat ch_var 2
title @a subtitle ""
title @a title {text:"COMBAT !",color:"dark_red",bold:true}
particle minecraft:explosion 0.5 104 0.5 2 1 2 0 6
""" + son("entity.lightning_bolt.thunder", .5, 1.2) + "\n" + son("event.raid.horn", 8, 1),

"regen": """
scoreboard players add #regen ch_var 1
execute if score #regen ch_var matches 120.. as @a[tag=combat] run function duel:regen_joueur
execute if score #regen ch_var matches 120.. run scoreboard players set #regen ch_var 0
""",

"regen_joueur": """
execute store result score @s ch_var run data get entity @s foodLevel
execute if score @s ch_var matches 18.. run effect give @s regeneration 3 0 true
""",

"gagne_j1": """
scoreboard players add @a[tag=j1] ch_manches 1
title @a subtitle {selector:"@a[tag=j1]",color:"green"}
function duel:fin_manche
""",

"gagne_j2": """
scoreboard players add @a[tag=j2] ch_manches 1
title @a subtitle {selector:"@a[tag=j2]",color:"green"}
function duel:fin_manche
""",

"fin_manche": """
execute as @a[tag=combat] run clear @s
tp @a[tag=combat] 0 131 0
kill @e[type=item]
kill @e[type=arrow]
scoreboard players set @a ch_morts 0
scoreboard players set #etat ch_var 3
scoreboard players set #compte ch_var 80
title @a title {text:"Manche gagnée par",color:"gold"}
""" + son("entity.player.levelup", .8, 1) + """
execute if entity @a[tag=combat,scores={ch_manches=2..}] run function duel:fin_match
""",

"etat_pause": """
scoreboard players remove #compte ch_var 1
execute if score #compte ch_var matches ..0 run function duel:manche
""",

"fin_match": """
title @a subtitle {selector:"@a[tag=combat,scores={ch_manches=2..}]",color:"green"}
title @a title {text:"VICTOIRE",color:"gold",bold:true}
tellraw @a [{selector:"@a[tag=combat,scores={ch_manches=2..}]",color:"green"},{text:" gagne le duel ! Bouton doré pour le match suivant.",color:"gold"}]
function duel:remise_a_zero
scoreboard players set #feux ch_var 9
schedule function duel:feux 5t
""" + son("ui.toast.challenge_complete", 1, 1),

"annule": """
tellraw @a {text:"Un joueur a quitté : duel annulé, à relancer avec le bouton.",color:"red"}
tp @a 0 131 0
clear @a
kill @e[type=item]
kill @e[type=arrow]
function duel:remise_a_zero
""",

"remise_a_zero": """
tag @a remove combat
tag @a remove j1
tag @a remove j2
effect clear @a
tp @a 0 131 0
scoreboard players set #etat ch_var 0
time set midnight
""",
}

fichiers.update(decor_arene.fonctions())

for nom, texte in fichiers.items():
    (F / f"{nom}.mcfunction").write_text(texte.strip() + "\n", encoding="utf-8")
print(len(fichiers), "fonctions écrites dans", F)
