// Pre-tow walkaround: tick each check before you pull out, reset for the next trip.
const CHECKS = [["Coupler locked", "Hitch"], ["Ball size matches", "Hitch"], ["Chains crossed", "Hitch"], ["Breakaway clipped", "Brakes"],
  ["7-pin plugged in", "Wiring"], ["Lights work", "Wiring"], ["Brakes tested", "Brakes"], ["Tire pressure", "Wheels"],
  ["Lug nuts torqued", "Wheels"], ["Load strapped", "Load"], ["Jack stowed", "Hitch"], ["Mirrors set", "Truck"]];
const NAMES = CHECKS.map(c => c[0]), PART = Object.fromEntries(CHECKS);
const PLANNER = "https://connorquigley.github.io/Tow_Rig_Planner/";

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const YELLOW = "#F5C518", TAGINK = "#1C1F24", TAGGRAY = "#1C1F24CC";
const { t, second, muted, root: base } = system({ ground: "#1C1F24", well: "#2A2E35", ink: "#E8EAED", gray: "#E8EAEDB3", muted: "#E8EAED8C", accent: YELLOW });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };

widget = {
  layout: 2,
  initialState: { done: [] },
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // there a second tap on the row takes it back
  actions: {
    toggle(ctx, a) { const d = ctx.state.done; ctx.state.done = d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]; },
    undo(ctx) { ctx.state.done = ctx.state.done.slice(0, -1); },
    reset(ctx) { ctx.state.done = []; },
  },
  render(ctx) {
    const f = ctx.family, H = ctx.height, s = ctx.state, open = NAMES.filter(n => !s.done.includes(n)), left = open.length, done = s.done.length;
    const root = { ...base, align: "leading", spacing: 0 };
    const label = left ? "Tow checks" : "All checked", value = left ? left + " left" : "Ready";
    // The motif: a safety-yellow hitch tag that holds the count; its 12 marks fill as checks tick.
    const marks = size => Dots({ data: NAMES.map(n => s.done.includes(n) ? 1 : 0), columns: 6, gap: 0.35, shape: "rounded", color: TAGINK, empty: "#1C1F2440",
      width: size * 6 + size * 0.35 * 5, height: size * 2 + size * 0.35, label: done + " of " + NAMES.length + " checks done" });
    const big = font => t(value, font, "bold", { color: TAGINK, contentTransition: "numericText", accentable: true, minScale: 0.7, ...LEFT });
    const tag = (o, ...kids) => VStack({ align: "leading", spacing: 0, padding: 12, background: YELLOW, cornerRadius: 16, maxWidth: "infinity", margin: { horizontal: -4, top: -4 }, ...o }, kids);
    const tick = on => Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font: 20, color: on ? YELLOW : { color: "#E8EAED", opacity: 0.55 } });
    const row = (h, fs, part) => name => { const on = s.done.includes(name), o = { ...LEFT, lineLimit: fs < 15 ? 2 : 1 };
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 8, height: h, maxWidth: "infinity", label: (on ? "Done, " : "Not done, ") + name },
        tick(on), on ? second(name, fs, o) : t(name, fs, "semibold", o), part ? t(PART[name], fs, "regular", { color: muted, fixedSize: true }) : null)); };
    const again = Button({ action: "reset" }, HStack({ height: 40, clip: "capsule", background: YELLOW, ...WIDE }, t("New trip", 15, "semibold", { color: TAGINK })));
    const link = Link(PLANNER, Icon("arrow-square-out", { label: "Open tow planner", font: 17, color: TAGINK, width: 32, height: 32 }));

    if (f === "small") {
      const undo = Button({ action: "undo", hidden: !done }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: TAGINK, width: 32, height: 32 }));
      return VStack(root,
        tag({ padding: 10, spacing: 0 }, HStack({ spacing: 0, height: 32 }, t(left ? "Checks" : "All done", 15, "regular", { color: TAGGRAY, ...LEFT }), undo), big(28)),
        Spacer({ minLength: 0 }),
        left ? Button({ action: "toggle", args: { name: open[0] } }, HStack({ spacing: 6, height: 36, padding: { horizontal: 10 }, background: "#2A2E35", cornerRadius: 16, ...WIDE },
          tick(false), t(open[0], 13, "semibold", { lineLimit: 2, ...LEFT }))) : again);
    }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      tag({ width: 140, maxHeight: "infinity", margin: { leading: -4, vertical: -4 } }, t(label, 15, "regular", { color: TAGGRAY }), big(28), Spacer({ minLength: 0 }), marks(12)),
      left ? VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "checks", spacing: 0 }, NAMES.map(row(50, 13))))
           : VStack({ ...FULL, align: "leading", spacing: 4 }, t("Safe travels", 17, "semibold"), second("Re-check straps after 50 mi", 13, { lineLimit: 2 }), Spacer({ minLength: 0 }), again));

    const xl = f === "extraLarge" || f === "extraWide";
    const bigTag = tag({}, t(label, 15, "regular", { color: TAGGRAY }), big(xl ? 48 : 34),
      HStack({ align: "bottom", spacing: 8, padding: { top: 8 } }, marks(xl ? 20 : 14), Spacer({ minLength: 0 }), link));
    const tagH = xl ? 157 : 128;
    const header = Header({ height: 40 }, t("Next up", 17, "semibold", { ...LEFT, minScale: 0.9 }));
    const list = (h, part) => List({ id: "checks", spacing: 0 }, header, NAMES.map(row(h, 15, part)));
    const end = size => VStack({ ...FULL, align: "leading", spacing: 6 }, t("Safe travels", size, "semibold"), second("Re-check the coupler and straps after the first 50 miles.", 15, { lineLimit: 2 }), Spacer({ minLength: 0 }), again);
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ ...FULL, align: "leading", spacing: 12 }, bigTag, second("Tick each one at the rig before you pull out.", 15, { lineLimit: 2 }), Spacer({ minLength: 0 })),
      left ? VStack({ ...FULL, margin: { vertical: -4 } }, list((H - 72) / 7, true)) : end(20));
    const h = xl ? (H - 32 - tagH - 12 - 40) / 9.2 : (H - 32 - tagH - 12 - 40) / 4;
    return VStack({ ...root, spacing: 12 }, bigTag, left ? VStack({ ...FULL, margin: { bottom: -4 } }, list(h, true)) : end(20));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = ctx.state.done.length; return Gauge({ value: d, min: 0, max: NAMES.length, label: "Checks", valueLabel: String(d), style: "circularCapacity" }); },
    rectangular: ctx => { const d = ctx.state.done.length, l = NAMES.length - d; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Tow checks", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(l ? l + " of " + NAMES.length + " left" : "Ready to tow", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: d, total: NAMES.length })); },
    inline: ctx => { const l = NAMES.length - ctx.state.done.length; return Text(l ? "Tow checks: " + l + " left" : "Ready to tow", { lineLimit: 1, minScale: 0.6 }); },
  },
};
