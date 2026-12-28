local addonName, R = ...

local DS = {}
R.SoaringUI = DS
-- Compatibility for existing consumers
if addonName == "LootBook" or addonName == "RallyCall" then R.DS = DS end

-- Inherit HIGH from the panel. Leave room for nested rows, masks and
-- action buttons below each overlay without competing with system dialogs.
function DS.raiseOverlay(frame)
    frame:SetFrameLevel(frame:GetParent():GetFrameLevel() + 20)
end

local FONT_PATH = STANDARD_TEXT_FONT or "Fonts\\ARKai_T.ttf"

local function parseColor(hex, alpha)
    return {
        tonumber(hex:sub(1, 2), 16) / 255,
        tonumber(hex:sub(3, 4), 16) / 255,
        tonumber(hex:sub(5, 6), 16) / 255,
        alpha or 1,
        hex = hex,
    }
end

-- @THEME@

-- Camelot RoleCountLargeNoScriptsTemplate
local mediaRoot = "Interface\\AddOns\\" .. addonName .. "\\" .. (R.SoaringMediaPath or "")
DS.media = {
    logo = R.SoaringLogo or ((addonName == "RallyCall" or addonName == "LootBook") and mediaRoot .. "RallyCall.tga" or mediaRoot .. "UsersThree.tga"),
    refresh = mediaRoot .. "Refresh.tga",
    usersThree = mediaRoot .. "UsersThree.tga",
    gearSix = mediaRoot .. "GearSix.tga",
    xRegular = mediaRoot .. "XRegular.tga",
    plus = mediaRoot .. "PlusRegular.tga",
    user = mediaRoot .. "User.tga",
    roleAtlas = {
        TANK    = "groupfinder-icon-role-large-tank",
        HEALER  = "groupfinder-icon-role-large-heal",
        DAMAGER = "groupfinder-icon-role-large-dps",
    },
}

function DS.resolveColor(token)
    if type(token) == "table" then return token end
    return DS.color[token] or DS.color.textPrimary
end

function DS.rgba(token)
    local c = DS.resolveColor(token)
    return c[1], c[2], c[3], c[4]
end

function DS.hex(token)
    return DS.resolveColor(token).hex
end

function DS.colorize(text, token)
    return "|cff" .. DS.hex(token) .. (text or "") .. "|r"
end

function DS.classHex(classFilename)
    local c = classFilename and RAID_CLASS_COLORS and RAID_CLASS_COLORS[classFilename]
    if c and c.colorStr then return c.colorStr:sub(-6) end
    return DS.hex("textPrimary")
end

function DS.classRGB(classFilename)
    local hex = DS.classHex(classFilename)
    return tonumber(hex:sub(1, 2), 16) / 255,
        tonumber(hex:sub(3, 4), 16) / 255,
        tonumber(hex:sub(5, 6), 16) / 255
end

function DS.setFill(tex, token)
    tex:SetColorTexture(DS.rgba(token))
end

function DS.setTextColor(fs, token)
    local r, g, b = DS.rgba(token)
    fs:SetTextColor(r, g, b)
end
