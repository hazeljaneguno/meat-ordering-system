/* =========================================
   DELIVERY SCHEDULE CONFIGURATION
========================================= */

const PHILIPPINE_OFFSET = 8 * 60 * 60 * 1000;

const DELIVERY_DAY = 0; // Sunday


/* =========================================
   GET NEXT SUNDAY DELIVERY DATE
========================================= */

export function sunday() {

    const now = new Date();

    // Convert current time to Philippine time
    const local = new Date(
        now.getTime() + PHILIPPINE_OFFSET
    );

    // Calculate days until next Sunday
    let days = (
        DELIVERY_DAY - local.getUTCDay() + 7
    ) % 7;

    // Orders placed on Sunday go to next Sunday
    if (days === 0) {
        days = 7;
    }

    local.setUTCDate(
        local.getUTCDate() + days
    );

    // Return YYYY-MM-DD
    return local.toISOString().slice(0, 10);
}