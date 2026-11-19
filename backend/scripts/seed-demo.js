// create a "lived-in" demo account for trying things out and for the defense:
// about 45 days of study sessions and feeds, so every achievement, theme, item
// and fur colour is unlocked
//
// run: npm run seed:demo   (works on the database in .env; run it again to start the demo over)
// sign in: demo@catslock.local / Demo12345

const knex = require("../db");
const { createAccount } = require("../lib/accounts");
const { syncProgress } = require("../lib/progress");

const DEMO = { name: "Demo", email: "demo@catslock.local", password: "Demo12345", major: "Programtervező informatikus", timezone: "Europe/Budapest" };
const DAYS = 45; // days back from yesterday, every day with study (long streaks)
const MIN = 60;

// make a local date `daysAgo` days before today at hh:mm
function at(daysAgo, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

// list the sessions: two a day, plus the special ones the achievements ask for
function demoSessions() {
  const list = [];
  const add = (daysAgo, hour, minute, subject, minutes, mode = "Pomodoro") =>
    list.push({ completed_at: at(daysAgo, hour, minute), subject_name: subject, study_time: minutes * MIN, mode });

  for (let day = DAYS; day >= 1; day--) {
    add(day, 10, 0, "Mathematics", 50, "Focused"); // 50 minutes: Deep Diver
    add(day, 14, 30, "Computer Science", 25);
    if (day % 5 === 0) add(day, 23, 30, "Statistics", 25); // late night: Night Owl
  }
  add(3, 6, 30, "Statistics", 25); // early morning: Early Bird
  add(4, 18, 0, "Computer Science", 90, "Deep Session"); // 90 minutes: Marathon
  for (let i = 0; i < 10; i++) add(2, 8 + i, 45, "Mathematics", 25); // 10 of one subject in a day: Sprint
  return list;
}

// list the feeds: four a day for the last 40 days (all the cat-care achievements)
function demoFeeds() {
  const list = [];
  for (let day = 40; day >= 1; day--) list.push(at(day, 9, 0), at(day, 13, 0), at(day, 17, 0), at(day, 20, 0));
  return list;
}

async function main() {
  await knex.transaction(async (trx) => {
    // start over: delete the old demo account (everything belonging to it goes with it)
    await trx("users").where({ email: DEMO.email }).del();

    const user_id = await createAccount(trx, DEMO);
    await trx("user_settings").where({ user_id }).update({ onboarded: true });
    const { cat_id } = await trx("cat").where({ user_id }).first("cat_id");

    await trx("study_sessions").insert(demoSessions().map((s) => ({ ...s, user_id })));
    await trx("cat_feeds").insert(demoFeeds().map((fed_at) => ({ cat_id, user_id, fed_at })));

    // count the achievements, the fish and the unlocks the same way the app does
    const progress = await syncProgress(trx, user_id);
    console.log(`Demo account ready: ${DEMO.email} / ${DEMO.password}`);
    console.log(`${progress.achievements.length} achievements, ${progress.unlockedThemes.length} themes, ${progress.treats} fish earned`);
  });
  await knex.destroy();
}

main().catch(async (error) => {
  console.error(error);
  await knex.destroy();
  process.exit(1);
});
