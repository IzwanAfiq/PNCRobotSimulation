// Custom robot blocks, their JavaScript/Python generators, and toolbox building.
(function () {
  const t = I18N.t;
  const JS = javascript.javascriptGenerator;
  const PY = python.pythonGenerator;
  const ACTION = 210;
  const SENSOR = 160;

  Blockly.common.defineBlocksWithJsonArray([
    { type: 'robot_move', message0: t('b_move'), previousStatement: null, nextStatement: null, colour: ACTION, tooltip: t('t_move') },
    { type: 'robot_turn_left', message0: t('b_left'), previousStatement: null, nextStatement: null, colour: ACTION, tooltip: t('t_turn') },
    { type: 'robot_turn_right', message0: t('b_right'), previousStatement: null, nextStatement: null, colour: ACTION, tooltip: t('t_turn') },
    { type: 'robot_pick', message0: t('b_pick'), previousStatement: null, nextStatement: null, colour: 30, tooltip: t('t_pick') },
    { type: 'robot_drop', message0: t('b_drop'), previousStatement: null, nextStatement: null, colour: 30, tooltip: t('t_drop') },
    { type: 'robot_path_ahead', message0: t('b_pathAhead'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_path_left', message0: t('b_pathLeft'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_path_right', message0: t('b_pathRight'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_at_goal', message0: t('b_atGoal'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_item_here', message0: t('b_itemHere'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_carrying', message0: t('b_carrying'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
    { type: 'robot_on_pad', message0: t('b_onPad'), output: 'Boolean', colour: SENSOR, tooltip: t('t_sensor') },
  ]);

  // name -> [JavaScript call, Python call]
  const ACTIONS = {
    robot_move: ['moveForward', 'move_forward'],
    robot_turn_left: ['turnLeft', 'turn_left'],
    robot_turn_right: ['turnRight', 'turn_right'],
    robot_pick: ['pickUp', 'pick_up'],
    robot_drop: ['drop', 'drop'],
  };
  const SENSORS = {
    robot_path_ahead: ['pathAhead', 'path_ahead'],
    robot_path_left: ['pathLeft', 'path_left'],
    robot_path_right: ['pathRight', 'path_right'],
    robot_at_goal: ['atGoal', 'at_goal'],
    robot_item_here: ['itemHere', 'item_here'],
    robot_carrying: ['isCarrying', 'is_carrying'],
    robot_on_pad: ['onPad', 'on_pad'],
  };

  for (const [type, [js, py]] of Object.entries(ACTIONS)) {
    // `await` is only added when running; the code view shows plain calls.
    JS.forBlock[type] = () => (JS.RUN_MODE ? 'await ' : '') + 'robot.' + js + '();\n';
    PY.forBlock[type] = () => 'robot.' + py + '()\n';
  }
  for (const [type, [js, py]] of Object.entries(SENSORS)) {
    JS.forBlock[type] = () => ['robot.' + js + '()', javascript.Order.FUNCTION_CALL];
    PY.forBlock[type] = () => ['robot.' + py + '()', python.Order.FUNCTION_CALL];
  }

  // User-defined functions may contain robot actions, which are asynchronous
  // when running. Make calls `await` in run mode (definitions are made `async`
  // in app.js after code generation).
  const callNoReturn = JS.forBlock['procedures_callnoreturn'];
  JS.forBlock['procedures_callnoreturn'] = function (block, gen) {
    const code = callNoReturn.call(this, block, gen);
    return JS.RUN_MODE ? 'await ' + code : code;
  };
  const callReturn = JS.forBlock['procedures_callreturn'];
  JS.forBlock['procedures_callreturn'] = function (block, gen) {
    const [code, order] = callReturn.call(this, block, gen);
    return JS.RUN_MODE ? ['(await ' + code + ')', javascript.Order.ATOMIC] : [code, order];
  };

  // Toolbox entries by short name.
  const num = (n) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
  const ENTRY = {
    move: { kind: 'block', type: 'robot_move' },
    left: { kind: 'block', type: 'robot_turn_left' },
    right: { kind: 'block', type: 'robot_turn_right' },
    pick: { kind: 'block', type: 'robot_pick' },
    drop: { kind: 'block', type: 'robot_drop' },
    repeat: { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: num(3) } },
    until: { kind: 'block', type: 'controls_whileUntil', fields: { MODE: 'UNTIL' } },
    while: { kind: 'block', type: 'controls_whileUntil', fields: { MODE: 'WHILE' } },
    if: { kind: 'block', type: 'controls_if' },
    ifelse: { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
    not: { kind: 'block', type: 'logic_negate' },
    and: { kind: 'block', type: 'logic_operation' },
    pathAhead: { kind: 'block', type: 'robot_path_ahead' },
    pathLeft: { kind: 'block', type: 'robot_path_left' },
    pathRight: { kind: 'block', type: 'robot_path_right' },
    atGoal: { kind: 'block', type: 'robot_at_goal' },
    itemHere: { kind: 'block', type: 'robot_item_here' },
    carrying: { kind: 'block', type: 'robot_carrying' },
    onPad: { kind: 'block', type: 'robot_on_pad' },
  };

  function fullToolbox() {
    const blocks = (names) => names.map((n) => ENTRY[n]);
    return {
      kind: 'categoryToolbox',
      contents: [
        { kind: 'category', name: t('c_robot'), colour: ACTION, contents: blocks(['move', 'left', 'right', 'pick', 'drop']) },
        { kind: 'category', name: t('c_sensors'), colour: SENSOR, contents: blocks(['pathAhead', 'pathLeft', 'pathRight', 'atGoal', 'itemHere', 'carrying', 'onPad']) },
        {
          kind: 'category', name: t('c_loops'), categorystyle: 'loop_category',
          contents: [
            ENTRY.repeat, ENTRY.until, ENTRY.while,
            { kind: 'block', type: 'controls_for', inputs: { FROM: num(1), TO: num(5), BY: num(1) } },
            { kind: 'block', type: 'controls_flow_statements' },
          ],
        },
        {
          kind: 'category', name: t('c_logic'), categorystyle: 'logic_category',
          contents: [
            ENTRY.if, ENTRY.ifelse,
            { kind: 'block', type: 'logic_compare' },
            ENTRY.and, ENTRY.not,
            { kind: 'block', type: 'logic_boolean' },
          ],
        },
        {
          kind: 'category', name: t('c_math'), categorystyle: 'math_category',
          contents: [
            { kind: 'block', type: 'math_number' },
            { kind: 'block', type: 'math_arithmetic', inputs: { A: num(1), B: num(1) } },
            { kind: 'block', type: 'math_random_int', inputs: { FROM: num(1), TO: num(4) } },
            { kind: 'block', type: 'math_number_property', inputs: { NUMBER_TO_CHECK: num(0) } },
          ],
        },
        { kind: 'sep' },
        { kind: 'category', name: t('c_vars'), categorystyle: 'variable_category', custom: 'VARIABLE' },
        { kind: 'category', name: t('c_funcs'), categorystyle: 'procedure_category', custom: 'PROCEDURE' },
      ],
    };
  }

  window.RobotBlocks = {
    toolbox(spec) {
      if (spec === 'full') return fullToolbox();
      return { kind: 'flyoutToolbox', contents: spec.map((n) => ENTRY[n]) };
    },
  };
})();
