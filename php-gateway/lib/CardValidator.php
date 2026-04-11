<?php
class CardValidator
{
    /**
     * Luhn algorithm check
     */
    public static function luhn(string $number): bool
    {
        $number  = preg_replace('/\D/', '', $number);
        $length  = strlen($number);
        $parity  = $length % 2;
        $total   = 0;

        for ($i = $length - 1; $i >= 0; $i--) {
            $digit = (int) $number[$i];
            if ($i % 2 === $parity) {
                $digit *= 2;
                if ($digit > 9) $digit -= 9;
            }
            $total += $digit;
        }

        return ($total % 10) === 0;
    }

    /**
     * Validate MM/YY expiry
     */
    public static function expiry(string $expiry): bool
    {
        if (!preg_match('/^(\d{2})\/(\d{2})$/', $expiry, $m)) return false;

        $month = (int) $m[1];
        $year  = (int) ('20' . $m[2]);

        if ($month < 1 || $month > 12) return false;

        $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        $exp = DateTimeImmutable::createFromFormat('m/Y', "$month/$year");

        return $exp && $exp >= $now->modify('first day of this month');
    }

    /**
     * Detect card brand from number prefix
     */
    public static function brand(string $number): string
    {
        $number = preg_replace('/\D/', '', $number);
        return match (true) {
            str_starts_with($number, '4')                      => 'Visa',
            (bool) preg_match('/^5[1-5]/', $number)           => 'Mastercard',
            (bool) preg_match('/^3[47]/', $number)            => 'Amex',
            str_starts_with($number, '6011')                  => 'Discover',
            default                                            => 'Unknown',
        };
    }

    /**
     * Full card validation
     */
    public static function validate(string $number, string $expiry, string $cvv): array
    {
        $errors = [];
        $clean  = preg_replace('/\D/', '', $number);

        if (strlen($clean) < 13 || strlen($clean) > 19) $errors[] = 'Número de tarjeta inválido';
        elseif (!self::luhn($clean))                       $errors[] = 'Número de tarjeta inválido (Luhn)';

        if (!self::expiry($expiry)) $errors[] = 'Fecha de vencimiento inválida';

        if (!preg_match('/^\d{3,4}$/', $cvv)) $errors[] = 'CVV inválido';

        return $errors;
    }
}
