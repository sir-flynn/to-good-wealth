// What can happen to somebody on a journey, each in a game of its own.
import assert from 'node:assert/strict'
import { sleep, until } from '../serve.mjs'
import { arrived, askToGo, atTheBoard, away, button, home, isTheirMove, lookRound, PATIENCE, setOff, sitDown, sitDownTogether, wantTheWorld } from './table.mjs'

const PHONE = { width: 390, height: 844 }

const door = (person) => button(person, 'Look round the world')
/** What the keyboard is on. */
const chosen = ({ tab }) => tab.evaluate(() => document.activeElement.closest('button')?.textContent)

/** The game is theirs while a place is made ready, and a press on the picture skips the way there. */
async function skipping(browser, url, how) {
  const ada = await sitDown(browser, url, how)
  await askToGo(ada)
  await ada.tab.getByRole('status').filter({ hasText: /^Getting / }).waitFor()
  assert(await atTheBoard(ada), 'The game went away before there was anywhere to go')
  await ada.tab.getByRole('status').filter({ hasText: /^Flying to/ }).waitFor({ timeout: PATIENCE })
  assert.equal(await chosen(ada), 'Back to the board', 'The keyboard was left where nothing can be reached')
  await ada.tab.mouse.click(how.size.width / 2, how.size.height / 3)
  await arrived(ada)
  await button(ada, 'Back to the board').press('Enter')
  await until(async () => await chosen(ada) === 'Skip to the board', 'the keyboard to be on the way home')
  await ada.tab.keyboard.press('Enter')
  await home(ada)
  await until(async () => await chosen(ada) === 'Look round the world', 'the keyboard to be where it was')
  return [ada]
}

/** Somebody else asks for a pause while Ada is flying home at leisure. She is there in a moment, with the question before her. */
async function needed(browser, url, how) {
  const [ada, ben] = await sitDownTogether(browser, url, how)
  await setOff(ada)
  await arrived(ada)
  await button(ada, 'Back to the board').click()
  await button(ada, 'Skip to the board').waitFor()
  await button(ben, 'Settings').click()
  await button(ben, 'Pause the game').click()
  const question = ada.tab.getByRole('group', { name: 'A pause' })
  await question.waitFor()
  await home(ada)
  await question.getByRole('button', { name: 'Pause' }).click()
  await until(() => ben.state.pause?.on, 'the pause')
  return [ada, ben]
}

/** By the keyboard, since the button for the list may lie over it in so small a window while the keyboard is on that. */
const settings = async (person, change) => {
  await button(person, 'Settings').press('Enter')
  await change(person.tab.getByRole('dialog', { name: 'Settings' }))
  await button(person, 'Close').click()
}

/** The way through the globe is still there after another level has been tried. */
async function levels(browser, url, how) {
  const ada = await sitDown(browser, url, how)
  await door(ada).waitFor({ state: 'attached' })
  for (const name of [/^High/, /^Low/]) await settings(ada, (sheet) => sheet.getByRole('radio', { name }).check())
  await sleep(1500)
  await setOff(ada)
  return [ada]
}

/** Asking for less movement takes the way through the globe with it, and leaves pictures of the places. */
async function lessMovement(browser, url, how) {
  const ada = await sitDown(browser, url, how)
  await wantTheWorld(ada)
  await button(ada, 'Fly there').first().waitFor()
  await button(ada, 'Close').click()
  await settings(ada, (sheet) => sheet.getByRole('switch', { name: /^Reduce motion/ }).check())
  await lookRound(ada)
  await button(ada, 'See the picture').first().waitFor()
  await until(async () => await button(ada, 'Fly there').count() === 0, 'the way through the globe to go')
  await button(ada, 'Close').click()
  return [ada]
}

/** Everything can be done with a finger on a phone. */
async function onAPhone(browser, url, how) {
  const ada = await sitDown(browser, url, { ...how, size: PHONE, touch: true })
  await setOff(ada)
  await ada.tab.touchscreen.tap(PHONE.width / 2, PHONE.height / 4)
  await arrived(ada)
  const { x, width } = await away(ada).boundingBox()
  assert(x >= 0 && x + width <= PHONE.width, 'The way home runs off the screen')
  await button(ada, 'Back to the board').tap()
  await button(ada, 'Skip to the board').tap()
  await home(ada)
  return [ada]
}

export const SCENES = { skipping, needed, levels, 'less movement': lessMovement, 'on a phone': onAPhone }

/** Takes one turn, which shows that the board can be played and not only seen. */
export async function playOn(person) {
  await until(() => isTheirMove(person), 'their turn', PATIENCE)
  const was = JSON.stringify([person.state.turnNo, person.state.phase, person.state.card])
  const move = person.tab.getByRole('region', { name: 'Your move' }).getByRole('button').and(person.tab.locator(':not([aria-disabled])'))
  await until(async () => {
    await move.last().click({ timeout: 5000 }).catch(() => {}) // the first press may only turn a page
    return JSON.stringify([person.state.turnNo, person.state.phase, person.state.card]) !== was
  }, 'the game to go on', PATIENCE)
}

/** Fails on whatever went wrong unseen: in the console, against the security policy, or by asking another host for something. */
export async function checkQuiet(people, url, what) {
  for (const { name, tab, problems, asked } of people) {
    assert.deepEqual(await tab.evaluate(() => window.broken), [], `The security policy was broken: ${what}`)
    assert.deepEqual(problems, [], `${name}'s console: ${what}`)
    assert.deepEqual(asked.filter((each) => !each.startsWith(url) && !each.startsWith(url.replace('http', 'ws'))), [], `Something was asked of another host: ${what}`)
  }
}
