/**
 * 队列回归测试：只测 PlayQueue 纯逻辑，不加载 vscode、不联网。
 *
 * 运行：node esbuild.mjs && node scripts/queue-sim.cjs
 */
const path = require("node:path");
const { buildSync } = require("esbuild");

const root = path.resolve(__dirname, "..");
buildSync({
  entryPoints: [path.join(root, "src", "queue.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: path.join(root, "dist", "queue.cjs"),
  logLevel: "silent",
});
const { PlayQueue } = require(path.join(root, "dist", "queue.cjs"));

const tracks = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1,
  name: `测试曲 ${i + 1}`,
  artists: ["测试歌手"],
  album: "",
  coverUrl: "",
  duration: 180000,
}));

const make = () => {
  const queue = new PlayQueue();
  queue.set(tracks.map((track) => ({ ...track })), 0, "回归测试");
  return queue;
};

function assert(condition, message) {
  if (!condition) throw new Error(`断言失败：${message}`);
}

function testCrossRoundPrevious() {
  for (let round = 0; round < 300; round += 1) {
    const queue = make();
    queue.setMode("shuffle");
    const order = queue.order;
    queue.index = order[order.length - 1];
    const previous = queue.current;
    const next = queue.next(false);
    assert(next, "跨轮 next 不应为空");
    const back = queue.previous();
    assert(back && back.id === previous.id, `跨轮后 previous 应回到 ${previous.id}，实际 ${back && back.id}`);
  }
  console.log("✓ 随机播放跨轮后「上一首」回到正确曲目");
}

function testCrossRoundNoRepeat() {
  for (let round = 0; round < 300; round += 1) {
    const queue = make();
    queue.setMode("shuffle");
    const order = queue.order;
    queue.index = order[order.length - 1];
    const previous = queue.current;
    const next = queue.next(false);
    assert(next && next.id !== previous.id, `跨轮不应重复上一首（${previous.id}）`);
  }
  console.log("✓ 随机播放跨轮不重复上一首");
}

function testPreviousInsideRound() {
  for (let round = 0; round < 100; round += 1) {
    const queue = make();
    queue.setMode("shuffle");
    queue.next(false);
    const back = queue.previous();
    assert(back && back.id === 1, `一轮内 previous 应回到 1，实际 ${back && back.id}`);
  }
  console.log("✓ 随机播放一轮内「上一首」正常回退");
}

function testSingleMode() {
  const queue = make();
  queue.setMode("single");
  const current = queue.current;
  const autoNext = queue.next(true);
  assert(autoNext && autoNext.id === current.id, "单曲循环自然播完应保持原曲");
  const manualNext = queue.next(false);
  assert(manualNext && manualNext.id !== current.id, "单曲循环手动切歌应换歌");
  console.log("✓ 单曲循环：自动续播原曲、手动切歌换曲");
}

function testOrderWrap() {
  const queue = make();
  queue.jump(4);
  assert(queue.next(false).id === 1, "顺序模式末尾 next 应回到第一首");
  queue.jump(0);
  assert(queue.previous().id === 5, "顺序模式开头 previous 应回到最后一首");
  console.log("✓ 顺序模式首尾循环");
}

testCrossRoundPrevious();
testCrossRoundNoRepeat();
testPreviousInsideRound();
testSingleMode();
testOrderWrap();
console.log("\n队列回归测试全部通过");
