// Dimensions are in feet internally; no room can be certified safe from dimensions alone.
export const simulatorDevices = [
  { id: 'garmin-r10', name: 'Garmin Approach R10', width: 8, depth: 15, height: 8, ball: 8, device: 6, maxDevice: 8, source: 'https://support.garmin.com/en-US/?faq=b16KkS9ljZ1BRQGvWB6bX7', basis: 'Garmin indoor minimum room and recommended placement range.' },
  { id: 'rapsodo-mlm2pro', name: 'Rapsodo MLM2PRO', width: null, depth: null, height: null, ball: 8, device: 7.5, maxDevice: null, source: 'https://rapsodo.com/pages/frequently-asked-golf-questions-faq?s=mlm2pro', basis: 'Rapsodo setup guidance: 8 ft to net, 7.5 ft behind ball. No room width or ceiling threshold used.' },
  { id: 'skytrak', name: 'SKYTRAK (side-mounted)', width: 10, depth: 12, height: null, ball: null, device: null, maxDevice: null, source: 'https://resources.skytrakgolf.com/hitting-bay-requirements', basis: 'SKYTRAK general bay guidance: 12 ft length, 10 ft width, 9 ft net height; swing clearance varies.' },
  { id: 'custom', name: 'Other / custom setup', width: null, depth: null, height: null, ball: null, device: null, maxDevice: null, source: null, basis: 'Use the exact specifications of your device and enclosure; no manufacturer thresholds applied.' },
] as const;

export type SimulatorDeviceId = typeof simulatorDevices[number]['id'];
export type RoomInput = { width: number; depth: number; height: number; setback: number; ballGap: number; deviceGap: number; screenWidth: number; screenHeight: number; matThickness: number; budget: number; costs: number[] };

export function planSimulatorRoom(input: RoomInput, id: SimulatorDeviceId) {
  const device = simulatorDevices.find(d => d.id === id);
  const dimensions = [input.width,input.depth,input.height,input.screenWidth,input.screenHeight,input.ballGap];
  const clearances = [input.setback,input.deviceGap,input.matThickness];
  if (!device || dimensions.some(n=>!Number.isFinite(n)||n<=0||n>100) || clearances.some(n=>!Number.isFinite(n)||n<0||n>100) ||
    !Number.isFinite(input.budget)||input.budget<0||input.costs.some(n=>!Number.isFinite(n)||n<0)) return null;
  const effectiveHeight = input.height-input.matThickness;
  const remainingDepth = input.depth-input.setback-input.ballGap-input.deviceGap;
  const checks: {label: string; pass: boolean; detail: string}[] = [
    {label:'Screen width',pass:input.screenWidth<input.width,detail:'Screen must leave room for enclosure/frame and side protection.'},
    {label:'Screen height',pass:input.screenHeight<input.height,detail:'Check enclosure and ceiling mounting dimensions, not just image height.'},
    {label:'Depth remaining',pass:remainingDepth>0,detail:'Remaining space must fit the device, any rear clearance and walkway.'},
    {label:'Height above mat',pass:effectiveHeight>0,detail:'Actual swing clearance from the hitting surface must be verified separately.'},
  ];
  if(device.width!==null) checks.push({label:'Manufacturer room width',pass:input.width>=device.width,detail:`${device.width} ft minimum per listed guidance.`});
  if(device.depth!==null) checks.push({label:'Manufacturer room depth',pass:input.depth>=device.depth,detail:`${device.depth} ft minimum per listed guidance.`});
  if(device.height!==null) checks.push({label:'Manufacturer room height',pass:input.height>=device.height,detail:`${device.height} ft minimum per listed guidance; not a swing-clearance guarantee.`});
  if(device.ball!==null) checks.push({label:'Ball-to-screen / net spacing',pass:input.ballGap>=device.ball,detail:`At least ${device.ball} ft from ball to screen/net per listed guidance.`});
  if(device.device!==null) checks.push({label:'Launch monitor behind ball',pass:input.deviceGap>=device.device&&(device.maxDevice===null||input.deviceGap<=device.maxDevice),detail:device.maxDevice===null?`At least ${device.device} ft planning allowance; align to exact device instructions.`:`${device.device}–${device.maxDevice} ft placement range.`});
  const cost=input.costs.reduce((sum,n)=>sum+n,0);
  if(!Number.isFinite(cost)) return null;
  return { device, remainingDepth, effectiveHeight, sideSpace:(input.width-input.screenWidth)/2, checks, conflict:checks.some(c=>!c.pass), cost, budgetRemaining:input.budget-cost };
}
