function normalizeSeat(input) {
  return String(input || '').trim().toUpperCase();
}

function parseSeat(seatNumber) {
  const match = /^([A-Z]+)(\d+)$/.exec(seatNumber);
  if (!match) {
    return null;
  }

  const rowLetters = match[1];
  const col = Number(match[2]);

  let rowIndex = 0;
  for (let i = 0; i < rowLetters.length; i += 1) {
    rowIndex = rowIndex * 26 + (rowLetters.charCodeAt(i) - 64);
  }

  return { row: rowIndex, col };
}

function seatRowLabel(rowIndex) {
  let index = Number(rowIndex);
  if (!Number.isInteger(index) || index < 1) {
    return '';
  }

  let label = '';
  while (index > 0) {
    const rem = (index - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    index = Math.floor((index - 1) / 26);
  }

  return label;
}

function seatPrice(basePrice, seatNumber, rowPrices) {
  const parsed = parseSeat(seatNumber);
  if (!parsed) {
    return basePrice;
  }

  const rowLabel = seatRowLabel(parsed.row);
  if (rowPrices) {
    const rowSpecificPrice = typeof rowPrices.get === 'function' ? rowPrices.get(rowLabel) : rowPrices[rowLabel];
    if (typeof rowSpecificPrice === 'number' && rowSpecificPrice >= 0) {
      return rowSpecificPrice;
    }
  }

  const premium = parsed.row <= 2 ? 80 : parsed.row <= 4 ? 40 : 0;
  return basePrice + premium;
}

function isSeatWithinTheater(seatNumber, theater) {
  const parsed = parseSeat(seatNumber);
  if (!parsed || !theater) {
    return false;
  }

  return parsed.row >= 1 && parsed.row <= theater.seatRows && parsed.col >= 1 && parsed.col <= theater.seatCols;
}

module.exports = { normalizeSeat, parseSeat, seatRowLabel, seatPrice, isSeatWithinTheater };
