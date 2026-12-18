import 'package:flutter_test/flutter_test.dart';
import 'package:mema_rtm_app/core/commission.dart';

void main() {
  test('FWA commission bands match MEMA structure', () {
    expect(fwaPercent(1, 1), 40);
    expect(fwaPercent(1, 10), 45);
    expect(fwaPercent(2, 10), 50);
    expect(fwaPercent(3, 25), 55);
    expect(fwaCommission(115000, 1, 1), 46000);
    expect(fwaCommission(115000, 1, 10), 51750);
  });

  test('FWA transport allowance is per GA by band', () {
    expect(fwaTransportTotal(10), 50000);
    expect(fwaTransportTotal(11), 110000);
    expect(fwaTransportTotal(21), 315000);
    expect(transportPerGa(0), 0);
  });

  test('SME commission is 30% and Lipa bands pay correctly', () {
    expect(smeCommissionOf(100000), 30000);
    expect(lipaPayoutOf(20, 0).total, 350000);
    expect(lipaPayoutOf(31, 1).bonus, 100000);
    expect(lipaPayoutOf(31, 1).hvcPay, 100000);
    expect(lipaPayoutOf(10, 0).nextBandAt, 15);
  });

  test('TZS formatting groups thousands', () {
    expect(formatTzs(115000), 'TSh 115,000');
    expect(formatTzs(1000000), 'TSh 1,000,000');
  });
}
