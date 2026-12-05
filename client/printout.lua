-- The interaction at each dyno's screen that lists its last runs to print, declared through Z.interact: a point or a
-- target option, see interaction in shared/config.lua. The server checks every list and print again in server/share.lua

local settings = Config.Settings.dyno
if (not settings.printout.enabled) then return end

-- Metres from the player
local markerDistance = 6.0
local reach = 2.0

local idleMs = 1000

-- Metres over the floor the point stands at beside a dyno without a screen
local bareHeight = 1.1

---@type table<integer, integer> @ The entity holding each dyno's interaction, by dyno id
local marked = {}

-- The list is open, so a second press does not stack another
local listing = false

-- The dyno stands between runs and the player's job may use it
---@param dyno ZykeDyno
---@return boolean mayPrint
local function mayPrint(dyno)
    if (dyno.run) then return false end

    local jobs = dyno.jobs or settings.jobs

    return not jobs or Z.isJob(jobs)
end

-- The screen the point stands on, or the bed of a dyno without one, and the point in that entity's frame
---@param dynoId integer
---@param dyno ZykeDyno
---@return integer? entity
---@return vector3? offset
local function getSpot(dynoId, dyno)
    local set = DynoProps.get(dynoId)
    if (not set) then return nil end
    if (set.screen and dyno.screen) then return set.screen, DynoScreen.getPrintOffset() end

    return set.bed, DynoGeometry.getPrintFloor(dyno) + vec3(0.0, 0.0, bareHeight)
end

---@param entry DynoPrintEntry
---@return ContextOption option
local function getOption(entry)
    local units = settings.units
    local power, torque = T("unit:" .. units.power), T("unit:" .. units.torque)

    return {
        title = entry.label or entry.plate,
        description = ("%s  |  %.0f %s  |  %s"):format(entry.plate, DynoFormula.toPowerUnit(entry.wheelKw), power, entry.date),
        icon = "print",
        args = entry.rowId,
        metadata = {
            {label = T("nui:plate"), value = entry.plate},
            {label = T("nui:peakPower"), value = ("%.0f %s %s %.0f %s"):format(DynoFormula.toPowerUnit(entry.wheelKw), power, T("nui:at"), entry.powerRpm, T("nui:rpm"))},
            {label = T("nui:peakTorque"), value = ("%.0f %s %s %.0f %s"):format(DynoFormula.toTorqueUnit(entry.wheelNm), torque, T("nui:at"), entry.torqueRpm, T("nui:rpm"))},
            {label = T("nui:engine"), value = ("%.0f %s"):format(DynoFormula.toPowerUnit(entry.engineKw), power)},
            {label = T("nui:drivetrain"), value = entry.drive},
            {label = T("nui:date"), value = entry.date},
        },
    }
end

-- The run the player picks from the dyno's last runs, newest first
---@param dynoId integer
---@return integer? rowId
local function pickRun(dynoId)
    local entries = Z.callback.request("zyke_dyno:GetPrintList", nil, dynoId)
    if (not entries) then return nil end
    if (#entries == 0) then Z.notify("noSheets") return nil end

    local options = {}

    for i = 1, #entries do
        options[i] = getOption(entries[i])
    end

    local rowId = Z.openContext({title = T("title:sheets"), description = T("menu:sheetsHint"), icon = "print", options = options})

    return math.type(rowId) == "integer" and rowId or nil
end

---@param dynoId integer
local function openList(dynoId)
    if (listing) then return end

    listing = true

    local rowId = pickRun(dynoId)

    listing = false

    if (not rowId) then return end

    TriggerServerEvent("zyke_dyno:PrintSheet", dynoId, rowId)
end

---@param ctx InteractionContext
---@return boolean canInteract
local function canPrintAt(ctx)
    local dyno = GetDynos()[ctx.data]

    return dyno ~= nil and mayPrint(dyno)
end

---@param ctx InteractionContext
local function printAt(ctx)
    openList(ctx.data)
end

---@return boolean offered
local function canOfferPrint()
    local ped = PlayerPedId()

    return not IsPedInAnyVehicle(ped, false) and not IsEntityDead(ped)
end

---@param dynoId integer
---@return string id
local function getInteractionId(dynoId)
    return "print:" .. dynoId
end

---@param dynoId integer
---@param entity integer
---@param offset vector3
local function addInteraction(dynoId, entity, offset)
    marked[dynoId] = entity

    Z.interact.add(getInteractionId(dynoId), {
        entity = entity,
        offset = offset,
        reach = reach,
        showDistance = markerDistance,
        enabled = canOfferPrint,
        data = dynoId,
        options = {
            {id = "print", label = T("control:print"), icon = "fas fa-print", canInteract = canPrintAt, onSelect = printAt},
        },
    })
end

-- Keeps one interaction on the screen, or the bed, of each dyno whose props stand
local function refreshInteractions()
    local dynos = GetDynos()

    for dynoId, entity in pairs(marked) do
        local dyno = dynos[dynoId]

        if (not dyno or getSpot(dynoId, dyno) ~= entity) then
            Z.interact.remove(getInteractionId(dynoId))

            marked[dynoId] = nil
        end
    end

    for dynoId, dyno in pairs(dynos) do
        local entity, offset = getSpot(dynoId, dyno)
        if (entity and offset and not marked[dynoId]) then addInteraction(dynoId, entity, offset) end
    end
end

-- A target option keeps the label it was added with, the loop adds them again
Z.onLanguageChange(function()
    for dynoId in pairs(marked) do
        Z.interact.remove(getInteractionId(dynoId))

        marked[dynoId] = nil
    end
end)

Z.interact.configure({style = settings.interaction == "target" and "target" or "point"})

CreateThread(function()
    while (true) do
        refreshInteractions()

        Wait(idleMs)
    end
end)