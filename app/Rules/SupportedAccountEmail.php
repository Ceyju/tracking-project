<?php

namespace App\Rules;

use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class SupportedAccountEmail implements ValidationRule
{
    public function __construct(private readonly bool $allowInternal = true)
    {
    }

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): \Illuminate\Translation\PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! User::isSupportedEmail($value)) {
            $fail('Use an @gmail.com, @yahoo.com, or @example.com email address.');

            return;
        }

        if (! $this->allowInternal && User::isInternalEmail($value)) {
            $fail('The @example.com domain is reserved for developer and administrator accounts.');
        }
    }
}
