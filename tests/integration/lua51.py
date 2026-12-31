"""Run the suite's Lua CLI forms using the same Lua 5.1 VM as LootBook."""
import sys

from lupa.lua51 import LuaRuntime

lua = LuaRuntime()
lua.execute("os.setlocale('C')")
script, *args = sys.argv[1:]
lua.globals().arg = lua.table_from(args)
lua.globals().arg[0] = script
if script == '-e':
    lua.execute(args[0])
elif script == '-':
    lua.execute(sys.stdin.read())
else:
    lua.execute('dofile(...)', script)
