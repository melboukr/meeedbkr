import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkDemo } from '../src/work-demo.ts';
import { createPersonalDemo } from '../src/personal-demo.ts';

function poseAt(demo, progress) {
  demo.setProgress(progress);
  const pose = [];
  demo.object.traverse(part => {
    part.updateMatrix();
    pose.push([part.visible, part.material?.id, ...part.matrix.elements]);
  });
  return pose;
}

test('each built-in demonstration rewinds to the exact pose it showed going forward', () => {
  const exhibit = {
    groups: [{ label: 'Query', count: 4 }, { label: 'Store', count: 2 }],
    rows: [{ label: 'Model', value: 56 }, { label: 'Baseline', value: 21 }],
  };
  for (const scene of ['mcp', 'evidence', 'archive', 'marketplace', 'orchestrator', 'taxi']) {
    const demo = createWorkDemo(scene, exhibit) ?? createPersonalDemo(scene, exhibit);
    const positions = [0, .25, .5, .85, 1];
    const forward = positions.map(progress => poseAt(demo, progress));
    for (let i = 1; i < positions.length; i++) {
      assert.notDeepEqual(forward[i], forward[i - 1], scene + ' changes during inspection');
    }
    for (let i = positions.length - 1; i >= 0; i--) {
      assert.deepEqual(poseAt(demo, positions[i]), forward[i], scene + ' rewinds');
    }
  }
});
