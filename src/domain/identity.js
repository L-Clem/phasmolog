// Public display names are optional. Never use them as a key or a credential.
export const playerId = value => Number.isInteger(value) && value >= 1 && value <= 4;
export const validName = name => typeof name === 'string' && name.length <= 24 &&
  name.trim() === name && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name);
export const validIdentity = value => !!value && validName(value.name) &&
  (value.player === null || playerId(value.player));
