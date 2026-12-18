// Tuning numbers. Read through tune.x (value only).
(function (root) {
  var T = {
    steerRate: { value: 2.2, min: 0.5, max: 5, step: 0.1 },    // rad/s khi giữ nút lái
    assist:    { value: 1.35, min: 0, max: 4, step: 0.05 },    // rad/s tự bám hướng đường khi thả nút
    maxHead:   { value: 1.1, min: 0.5, max: 1.4, step: 0.05 }, // góc lái tối đa so với đường (rad)
    accel:     { value: 165, min: 40, max: 400, step: 5 },
    brake:     { value: 520, min: 100, max: 900, step: 10 },
    leanK:     { value: 7.0, min: 1, max: 20, step: 0.1 },      // sếp tự bám lại
    leanG:     { value: 19, min: 0, max: 60, step: 1 },         // quá điểm này sếp tự đổ thêm
    leanC:     { value: 2.7, min: 0, max: 10, step: 0.1 },      // giảm chấn
    leanKA:    { value: 0.0046, min: 0, max: 0.02, step: 0.0001 }, // gia tốc ngang -> nghiêng
    wallKick:  { value: 0.010, min: 0, max: 0.05, step: 0.001 },
    potKick:   { value: 1.25, min: 0, max: 4, step: 0.05 },
    deadEndPenalty: { value: 6, min: 0, max: 20, step: 1 }
  };
  var tune = {};
  for (var k in T) tune[k] = T[k].value;
  root.TUNE_DEF = T;
  root.tune = tune;
})(typeof window !== 'undefined' ? window : globalThis);
