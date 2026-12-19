// Yalnızca geliştirme: uygulamanın "şimdi"sini DEV_DAY_OFFSET gün ileri alır.
// 0 = kapalı. Release build'de (__DEV__ false) hiçbir şey yapmaz.
export const DEV_DAY_OFFSET = 6;

if (__DEV__ && DEV_DAY_OFFSET !== 0) {
  const RealDate = Date;
  const shiftMs = DEV_DAY_OFFSET * 24 * 60 * 60 * 1000;

  class ShiftedDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        super(RealDate.now() + shiftMs);
      } else {
        super(...args);
      }
    }

    static now() {
      return RealDate.now() + shiftMs;
    }
  }

  global.Date = ShiftedDate;
}
