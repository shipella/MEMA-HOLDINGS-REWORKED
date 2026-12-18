/// MEMA RTM commission math — Dart mirror of lib/rtm/commission.ts.
/// Used for instant estimates in the app; the CRM is the source of truth.
library;

class FwaBand {
  final int month;
  final double lowPercent;
  final double highPercent;
  const FwaBand(this.month, this.lowPercent, this.highPercent);
}

class TransportBand {
  final int min;
  final int? max;
  final int perGa;
  const TransportBand(this.min, this.max, this.perGa);
}

class LipaBonusBand {
  final int min;
  final int? max;
  final int amount;
  const LipaBonusBand(this.min, this.max, this.amount);
}

const fwaBands = [FwaBand(1, 40, 45), FwaBand(2, 45, 50), FwaBand(3, 50, 55)];
const fwaBandThreshold = 10;
const transportBands = [
  TransportBand(1, 10, 5000),
  TransportBand(11, 20, 10000),
  TransportBand(21, null, 15000),
];
const smePercent = 30;
const lipaPerQualified = 15000;
const lipaBonusBands = [
  LipaBonusBand(15, 20, 50000),
  LipaBonusBand(21, 25, 65000),
  LipaBonusBand(26, 30, 85000),
  LipaBonusBand(31, null, 100000),
];
const lipaHvcAmount = 100000;

int _roundMoney(double v) => v.round();

double fwaPercent(int monthIndex, int monthToDateSales) {
  final month = monthIndex.clamp(1, 3);
  final band = fwaBands.firstWhere(
    (b) => b.month == month,
    orElse: () => fwaBands.last,
  );
  return monthToDateSales >= fwaBandThreshold
      ? band.highPercent
      : band.lowPercent;
}

int fwaCommission(num amount, int monthIndex, int monthToDateSales) =>
    _roundMoney(
      amount.toDouble() * fwaPercent(monthIndex, monthToDateSales) / 100,
    );

int transportPerGa(int gaCount) {
  if (gaCount <= 0) return 0;
  for (final b in transportBands) {
    final max = b.max;
    if (gaCount >= b.min && (max == null || gaCount <= max)) return b.perGa;
  }
  return 0;
}

int fwaTransportTotal(int gaCount) => transportPerGa(gaCount) * gaCount;

int smeCommissionOf(num amount) =>
    _roundMoney(amount.toDouble() * smePercent / 100);

class LipaPayout {
  final int accountPay;
  final int bonus;
  final int hvcPay;
  final int total;
  final int? nextBandAt;
  final int? nextBandAmount;
  const LipaPayout(
    this.accountPay,
    this.bonus,
    this.hvcPay,
    this.total,
    this.nextBandAt,
    this.nextBandAmount,
  );
}

LipaPayout lipaPayoutOf(int qualified, int hvcCount) {
  final q = qualified < 0 ? 0 : qualified;
  final h = hvcCount < 0 ? 0 : hvcCount;
  int bonus = 0;
  for (final b in lipaBonusBands) {
    final max = b.max;
    if (q >= b.min && (max == null || q <= max)) bonus = b.amount;
  }
  final accountPay = q * lipaPerQualified;
  final hvcPay = h >= 1 ? lipaHvcAmount : 0;
  LipaBonusBand? next;
  for (final b in lipaBonusBands) {
    if (b.min > q) {
      next = b;
      break;
    }
  }
  return LipaPayout(
    accountPay,
    bonus,
    hvcPay,
    accountPay + bonus + hvcPay,
    next?.min,
    next?.amount,
  );
}

String formatTzs(num value) =>
    'TSh ${value.round().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},')}';
