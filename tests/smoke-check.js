const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const checks = [];
function check(name, pass) {
  checks.push({ name, pass: !!pass });
}

const index = read('index.html');
const patch = read('ironlog-patch.js');
const sw = read('service-worker.js');
const v2 = read('index-v2.html');
const bundle = read('app.bundle.js');
const loader = read('app-loader.js');
const manifest = JSON.parse(read('manifest.json'));
const generatedChunks = [...loader.matchAll(/app-chunks\/app\.\d+\.js/g)].map((match) => match[0]);
const coreHasBackupSafety = index.includes('BACKUP_KEYS') && index.includes('Backup file does not contain IronLog data');
const helperHasBackupSafety = patch.includes('normalizeBackup') && patch.includes('BACKUP_KEYS');
const coreOffersUndoExport = index.includes('Export your current IronLog data first?') && index.includes('Export a backup first?');
const helperOffersUndoExport = patch.includes('Export your current IronLog data first?') && patch.includes('Export a backup first?');

check('manifest has install metadata', manifest.name && manifest.start_url && manifest.icons && manifest.icons.length >= 2);
check('backup safety is available', coreHasBackupSafety || helperHasBackupSafety);
check('import/reset offer undo export', coreOffersUndoExport || helperOffersUndoExport);
check('Supabase secret keys are blocked', (index.includes('sb_secret_') && index.includes('service_role')) || (patch.includes('sb_secret_') && patch.includes('service_role')));
check('PWA update event is wired', index.includes('ironlog:update-ready') || patch.includes('SKIP_WAITING'));
check('deployed helper validates imports', helperHasBackupSafety);
check('deployed helper avoids duplicate backup UI', patch.includes("labels.includes('Backup')"));
check('deployed helper keeps safety snapshot', patch.includes('SAFETY_SNAPSHOT_KEY') && patch.includes('restoreSafetySnapshot'));
check('deployed helper normalizes imported routines', patch.includes('cleanRoutine') && patch.includes('cleanExercise'));
check('app opens to Today dashboard', index.includes("'train' : 'today'") && index.includes('function TodayView') && index.includes('<span>Today</span>'));
check('progress keeps calendar access', index.includes('onOpenCalendar') && index.includes('Calendar</button>'));
check('routine day tap or hold opens day preview', index.includes('function DayPreviewSheet') && index.includes('onOpenDay(d, routine, label)') && index.includes('const beginHold=') && index.includes('onStart={(idx=0)=>') && index.includes('Start workout'));
check('planned routines use guided flow', index.includes("mode: day ? 'guided' : 'open'") && index.includes('currentEntryIndex') && index.includes('className="guided-head"'));
check('routine defaults use 3 sets of 8 reps', index.includes('blankSets(planned?3:1, ex, planned)') && index.includes('set.targetReps=8') && index.includes('defaultSetFor(ex, planned)'));
check('set completion can auto-advance after touched fields', index.includes('function TrainView') && index.includes('advanceAfterSet') && index.includes("'Next: '+nx.name") && index.includes('return fields.every(f=>touched.includes(f));') && index.includes('clearUntouchedGoalValues') && index.includes('Auto-complete only after every required field has been touched') && index.includes('finishSet(ei,si,e,false)') && !index.includes('typing never auto-completes a set'));
check('check button accepts goal targets without typing them', index.includes('function applyTargetDefaults') && index.includes('if(useTargets) applyTargetDefaults(tk,set)') && index.includes('finishSet(ei,si,e,true)') && index.includes('Tap check to accept goal reps and start rest'));
check('set rows keep edit/add controls distinct', index.includes('selectSetInput') && index.includes('newSetAfter') && index.includes('className="set-remove"') && index.includes('<div>Done</div><div></div>') && index.includes('if(guided) e.currentEntryIndex=ei'));
check('live routine edits persist to day template', index.includes('persistRoutineDayShape') && index.includes('routineShapeFromEntries') && index.includes('targets:shape.targets') && index.includes('onRoutineUpdate={persistRoutineDayShape}') && index.includes('saveActive(e, true)') && /setActive\(e\);\s+if\(guided && onRoutineUpdate\) onRoutineUpdate\(e\);\s+if\(autoReady\)/.test(index));
check('workout discard moved into top options sheet', index.includes('function WorkoutOptionsSheet') && index.includes('Workout Options') && index.includes('Lose this active session') && index.includes('workout-options-btn') && !index.includes('className="btn btn-danger btn-sm" onClick={onDiscard}'));
check('guided workout removes current exercise from footer', index.includes('removeCurrentLabel') && index.includes('exercise-danger-zone') && index.includes('confirmRemoveEx(currentIndex)') && index.includes('e.currentEntryIndex=Math.max(0, Math.min(e.entries.length-1, nextCurrent))'));
check('plan day edits live sync into matching active workout', index.includes('mergePlanDayIntoActive') && index.includes('syncActiveWithPlanDay') && index.includes('Plan changes applied to active workout') && index.includes('syncEntryTargetsFromDay') && index.includes('entryHasSessionData'));
check('removed logged plan exercises become session-only', index.includes('sessionOnly:true') && index.includes('if(en.sessionOnly) return;') && index.includes('delete kept.group') && index.includes('sessionOnly: !!(en && en.sessionOnly)') && patch.includes('sessionOnly: !!(en && en.sessionOnly)'));
check('routine day editor preserves supersets and targets', index.includes('const saveDayEdits=()=>{') && index.includes('const rawGroups=day.groups||{}') && index.includes('useState(()=>clone(day.targets||{}))') && index.includes('targets:targetsOut') && index.includes('exerciseIds:orderedIds, groups'));
check('post-workout review gates final save', index.includes('function FinishReviewSheet') && index.includes('requestFinishWorkout') && index.includes('completeWorkout') && index.includes('Update routine plan') && index.includes('Save workout'));
check('skip today is separate from remove exercise', index.includes('skipped: !!(en && en.skipped)') && patch.includes('skipped: !!(en && en.skipped)') && index.includes('const skipEx=') && index.includes('Skip today') && index.includes('if(en.skipped) return true'));
check('flat rest default and warmups are available', index.includes('function WarmupSheet') && index.includes('warmupSetsFor') && index.includes('formatRest') && index.includes('startRest = (label, seconds=null)') && index.includes("store.get('restDefault',120)"));
check('progression engine gives next-session guidance', index.includes('function progressionFor') && index.includes('Progress next time') && index.includes('Hold weight') && index.includes('progression-card'));
check('structured machine setup fields are available', index.includes('const MACHINE_KEYS') && index.includes('parseMachineSettings') && index.includes('formatMachineSettings') && index.includes('machine-grid'));
check('training command bar and update polish exist', index.includes('train-command-bar') && index.includes('sync-status-pill') && index.includes('update-banner') && index.includes('ironlog:update-ready'));
check('routine templates preserve planned set targets', index.includes('planSetsFor') && index.includes('targets:d.targets||{}') && patch.includes('targets[id] = rows'));
check('workout timer starts after first logged set', index.includes('startedAt:null') && index.includes('if(!active.startedAt){ setElapsed(0); return; }') && index.includes('if(!e.startedAt) e.startedAt=Date.now();'));
check('guided workout shows exercise demo and targets', index.includes('workout-demo') && index.includes('function targetSummary') && index.includes('targetSummary(en, ex, unit)') && index.includes('<AnimatedDemo demo={demo} />'));
check('guided workout avoids duplicate current exercise header', index.includes('compactGuidedHeader=guided && !isSS') && index.includes("className={'log-ex-head'+(compactGuidedHeader?' compact':'')}") && index.includes('{!compactGuidedHeader && <Thumb ex={ex} />}'));
check('rest timer can schedule phone notifications', index.includes('requestRestNotificationPermission') && index.includes('SCHEDULE_REST_NOTIFICATION') && index.includes('Enable phone alerts') && index.includes('wakeLock') && sw.includes('showNotification') && sw.includes('notificationclick'));
check('rest notifications use lock-screen friendly options', sw.includes('requireInteraction:true') && sw.includes('vibrate:[180,80,180,80,260]') && sw.includes('TimestampTrigger') && sw.includes("action:'dismiss'"));
check('plan day resumes matching active workout instead of starting new', index.includes('const activeDay=!!(active && program && day && active.routineId===program.id && active.dayId===day.id)') && index.includes("activeDay?'Resume workout':'Start workout'") && index.includes("onResume={()=>{ setPreviewDay(null); setTab('train'); }}") && index.includes("isActiveDay?'Resume':'Start'"));
check('plate calculator is available for loadable exercises', index.includes('function PlateCalculatorSheet') && index.includes('calcPlateLoad') && index.includes('PLATES =') && index.includes('plateCalculatorApplies') && index.includes('setPlateCalc({exercise:ex, initialWeight:plateWeightFromSets(sets)})'));
check('machine settings persist from previous workouts', index.includes('machineSettings: String(en && en.machineSettings ||') && index.includes('machineSettings: (day && day.setups && day.setups[id]) || lastMachineSettingsFor(id)') && index.includes('lastMachineSettingsFor') && index.includes('updMachineSettings') && index.includes('Machine setup') && patch.includes('machineSettings: String(en && en.machineSettings ||'));
check('exercise muscle audit rules cover tertiary targeting', index.includes('MUSCLE_AUDIT_RULES') && index.includes('MUSCLE_AUDIT_OVERRIDES') && index.includes('auditedMuscleTiersFor') && index.includes('defaultMuscleTiersFor(ex).forEach') && index.includes('return tiers.map(normalizeTier).filter(Boolean).slice(0,3)'));
check('guided exercise click avoids blank screen crashes', index.includes('if(!ex) return false;') && index.includes('const validEntries=entries.filter') && index.includes('This routine day has exercises that no longer exist') && index.includes('if(!demo) return null;') && index.includes('const isVideo=demo.type==='));
check('exercise picker and detail resist black screens', index.includes('class AppErrorBoundary') && index.includes('<AppErrorBoundary><App/></AppErrorBoundary>') && index.includes('key={detailEx.id}') && index.includes('const safeSessions=rec && Array.isArray(rec.sessions)') && index.includes('const safeExercises=asArray(exercises)') && index.includes('if(!active){ setPickerFor(null); return; }'));
check('saved data is sanitized before render', index.includes('repairStoredIronLog') && index.includes("cleanLogs(store.get('logs', []))") && index.includes("cleanMeasurements(store.get('measurements', []))") && index.includes("cleanActive(store.get('active', null))") && index.includes('const safeLogs=asArray(logs)') && index.includes('const sets=asArray(en.sets)'));
check('routine day exercises support drag reorder', index.includes('function useDragReorder') && index.includes('reorder-handle') && index.includes('handleProps(') && index.includes('rowProps(') && index.includes("'.sheet-body'"));
check('plan day preview can save reordered exercises', index.includes('function DayPreviewSheet') && index.includes('onUpdateDay') && index.includes('updatePreviewDay') && index.includes('selectPreviewExercise') && index.includes('linkPair') && index.includes('unlinkId'));
check('plan day preview can add exercises without starting', index.includes('const addExercises=(selected)=>') && index.includes('setPicking(true)}>{I.plus}Add') && index.includes('No exercises yet') && index.includes('ExercisePicker exercises={exercises} preselected={ids}') && index.includes('onConfirm={addExercises}'));
check('live workouts can be reordered mid-session', index.includes('function WorkoutReorderSheet') && index.includes('onApply={applyReorder}') && index.includes('workout-actions') && index.includes('setShowReorder(true)') && index.includes('reorder-sheet') && index.includes('reorder-savebar'));
check('live add exercise can prompt for superset', index.includes('function ActiveAddOptionsSheet') && index.includes('activeAddPrompt') && index.includes('linkAddedExercisesToActiveSuperset') && index.includes('Superset with {anchor?anchor.name'));
check('reorder bottom space and long press no-select are protected', index.includes('--bottom-safe') && index.includes('scroll-padding-bottom') && index.includes('reorder-sheet .sheet-body{padding-bottom:calc(260px') && index.includes('document.body.style.userSelect') && index.includes('onSelectStart:(e)=>e.preventDefault()'));
check('reorder hold and drag states are visibly distinct', index.includes('const [holdId,setHoldId]=useState(null)') && index.includes('reorder-row.holding') && index.includes('body.is-reordering') && index.includes("+(holding?' holding':'')") && index.includes('setHoldId(id)'));
check('temporary reorder helper is removed', !fs.existsSync(path.join(root, 'ironlog-reorder-patch.js')) && !sw.includes('ironlog-reorder-patch.js'));
check('unilateral exercise variants are supported', index.includes('SIDE_OPTIONS') && index.includes('formatExerciseName') && index.includes('sideRepLabel') && index.includes('onVariant={createExerciseVariant}') && index.includes('Reps / '));
check('single-arm and single-leg library names are normalized', index.includes('Cable One Arm Triceps Extension') && index.includes('Bodyweight One Leg Glute Bridge') && !index.includes('"Cable Single-Arm Triceps Extension"') && !index.includes('"Bodyweight Single-Leg Glute Bridge"'));
check('backup cleaner preserves unilateral side', patch.includes("side = ex.side === 'arm' || ex.side === 'leg'") && patch.includes('side,') && patch.includes('One Arm') && patch.includes('One Leg'));
check('backup cleaner preserves paused workout timer', patch.includes('startedAt: item.startedAt == null ? null'));
check('weight plate equipment option exists', index.includes("'Weight Plate':{c:") && index.includes('Object.keys(EQUIP)'));
check('EZ bar equipment and exercises exist', index.includes("'EZ Bar':{c:") && index.includes('EZ Bar Curl') && index.includes('EZ Bar Skullcrusher') && index.includes("'ez bar'"));
check('tertiary muscles are editable and included in breakdowns', index.includes('function muscleTiersFor') && index.includes('ex.ter') && index.includes('Tertiary muscle (optional)') && index.includes('ter:ter||undefined') && patch.includes('ter: ex.ter ? String(ex.ter).trim() : undefined'));
check('compiled v2 shell removes browser Babel', v2.includes('app-loader.js') && !v2.includes('text/babel') && !v2.includes('babel.min.js'));
check('compiled bundle contains app mount', bundle.includes('ReactDOM.createRoot') || bundle.includes('createRoot'));
check('compiled loader references chunks', generatedChunks.length > 0 && loader.includes('eval'));
check('service worker caches helper', sw.includes('./ironlog-patch.js'));
check('service worker caches v2 shell', sw.includes('./index-v2.html') && sw.includes('./app-loader.js'));
check('service worker caches generated chunks', generatedChunks.every((file) => sw.includes(`./${file}`)));
check('service worker serves v2 shell', sw.includes("new URL('./index-v2.html'"));
check('service worker version bumped', /ironlog-v\d+/.test(sw));
check('routine export/import present', index.includes('function routineExportText') && index.includes('function parseRoutineImport') && index.includes('function ExportSheet') && index.includes('function ImportSheet') && index.includes('Import as new routine'));
check('assisted exercise mode present', index.includes('Drop assistance') && index.includes('bestAssist') && index.includes("'Lowest assist'") && index.includes('Load type') && index.includes('assisted:(track'));
check('rotation advances by variant then slot', index.includes('function rotationSequence') && index.includes('const seq=rotationSequence(days)'));
check('off day + weight-distance track', index.includes("wd: {label:'Weight & distance'") && index.includes("if(day&&day.off) return 'Off'") && index.includes('Off / rest') && index.includes('Distance unit'));
check('day warm-up/cooldown sections present', index.includes('const sortIdsBySection') && index.includes('SECTION_LABEL') && index.includes('sections:sectionsOut') && index.includes('Warm-up / Prep'));
check('day slot/variant model present', index.includes('const dayCode=') && index.includes('function daySlotIndex')===false && index.includes('const daySlotIndex=') && index.includes('variantLetter') && index.includes('addVersion') && index.includes('Add alternate version'));
check('app version badge matches sw cache version', (()=>{ const a=index.match(/APP_VERSION\s*=\s*'v(\d+)'/); const s=sw.match(/ironlog-v(\d+)'/); return !!(a && s && a[1] === s[1]); })());
check('v2 shell loads helper once, service worker serves shell as-is', v2.includes('<script src="./ironlog-patch.js" defer></script>') && v2.split('ironlog-patch.js').length === 2 && v2.includes('ironlog-fixed-bottom-patch') && !sw.includes('appShellWithPatch') && !sw.includes('v60') && !sw.includes('ironlog-update-patch.js') && !sw.includes('.replace('));
check('supersets: link/unlink + grouped flow', index.includes('const groupsOf') && index.includes('linkWithNext') && index.includes('unlinkGroup') && index.includes('superset-wrap') && index.includes('Superset: '));
check('swap: similar-exercise sheet with movement ranking', index.includes('function SwapSheet') && index.includes('function rankAlternates') && index.includes('movementName') && index.includes('setSwapFor'));
check('live swap rebuilds the replacement entry fresh', index.includes('const swapActiveEntry=') && index.includes('liveEntry(newId, true, day)') && index.includes('onSwap={swapActiveEntry}') && index.includes('if(old.group) fresh.group=old.group') && !index.includes('your sets carry over'));
check('progress tab opens the calendar by default', index.includes("onClick={()=>setTab('calendar')}>{I.trophy}<span>Progress</span>") && index.includes('onOpenRecords={()=>setTab(\'records\')}') && index.includes('onOpenRecords') && index.includes('Records</button>'));
check('exercise detail shows saved machine setup notes', index.includes('latestSetup') && index.includes('Machine setup:') && index.includes('s.machineSettings'));
check('stretch track logs time only', index.includes("s:  {label:'Stretch',       fields:['time']}") && index.includes("case 't': case 's':return t;") && index.includes("tk==='t'||tk==='s'") && index.includes("if(tk==='s') return +set.time||0;"));
check('generic stretches loaded for every body part', (index.match(/track:'s'/g)||[]).length>=24 && index.includes('Doorway Chest Stretch') && index.includes('Pigeon Stretch') && index.includes('Overhead Triceps Stretch') && index.includes('Standing Quad Stretch'));
check('day preview shows per-set targets and setup', index.includes('function setLine') && index.includes('Set {si+1}') && index.includes('entry.machineSettings') && index.includes('Planned: {targetSummary(entry, ex, unit)}'));
check('setup notes persist on the routine day', index.includes('day.setups[id]') && index.includes('nextSetups') && index.includes('onUpdateSetup') && index.includes('updDaySetup') && index.includes('setups:{...(day.setups||{})}'));
check('compare days swaps and moves exercises', index.includes('function DayCompareSheet') && index.includes('function swapDayPair') && index.includes('function moveDayExercise') && index.includes('Compare days') && index.includes('onChange={setDays}') && index.includes("nm!=='Day'") && index.includes('onSaveRoutine') && index.includes('Add a day to compare') && index.includes("whiteSpace:'normal'"));
check('day editor sets target weight and reps', index.includes('updTarget') && index.includes('targetSetsFor') && index.includes('Tap to set targets') && index.includes('targetsOut') && index.includes('unit={unit} onCreate={onCreateExercise}'));
check('assisted progress chart rises as assist falls', index.includes('function Spark({data, color, invert})') && index.includes('invert={!!ex.assisted}') && index.includes('Lowest assist'));
check('copying a day keeps its sections', index.includes('const copyDayToRoutine') && index.includes('sections:{...(day.sections||{})}'));
check('effective load uses stored bodyweight', index.includes('bodyweightOn') && index.includes('bestEff') && index.includes('Effective load = your bodyweight'));
check('progression hints cover distance and time tracks', index.includes("if(tk==='wd')") && index.includes("if(tk==='dt')") && index.includes("if(tk==='t'||tk==='s')") && index.includes("if(tk==='wt')") && index.includes('Faster pace') && index.includes('Longer hold'));
check('band and rear-delt seed exercises', index.includes("eq:'Band'") && index.includes('Band Pull-Apart') && index.includes('Band Pallof Press') && index.includes('Incline Rear Delt Raise') && index.includes("track:'r'"));
check('sync merges instead of replacing', index.includes('const mergeSyncData=') && index.includes('const mergeLogs=') && index.includes('pullAndMerge') && index.includes('ironlog_pre_sync_backup') && index.includes('cloudLogCountRef') && !index.includes('setLogs(cleanLogs(row.data.logs||[]))'));
check('compare days can delete and reorder exercises', index.includes('function deleteDayExercise') && index.includes('function CompareColumn') && index.includes('deleteSelected') && index.includes('reorderInDay') && index.includes('reorder-handle'));
check('records sort persists between visits', index.includes("store.get('recordsSort','az')") && index.includes("store.set('recordsSort',sortMode)"));
check('targets stay placeholders until actuals are entered', index.includes('goals never auto-log a set') && index.includes('return newEntry(id, planned, day);') && index.includes('placeholder={s[targetKey(f)]') && index.includes('Tap check to accept goal reps and start rest') && !index.includes('en.sets=asArray(en.sets).map(s=>applyTargetDefaults'));

const failed = checks.filter((item) => !item.pass);
checks.forEach((item) => {
  console.log(`${item.pass ? 'PASS' : 'FAIL'} ${item.name}`);
});

if (failed.length) {
  console.error(`\n${failed.length} smoke check(s) failed.`);
  process.exit(1);
}

console.log('\nAll IronLog smoke checks passed.');
