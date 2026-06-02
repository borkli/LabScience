UPDATE accounts_user
SET
    password = 'pbkdf2_sha256$1000000$ptxn0BBRwh55UWxA2y7Dff$sVdsORkoOIb6RXIUheLnD4KHtlT5R0h6TvPzJtUsF6c=',
    login = 'ilya.b',
    first_name = 'Илья',
    last_name = 'Б.',
    middle_name = '',
    position = 'исследователь'
WHERE email = 'researcher@example.com';

UPDATE organizations_organization
SET name = 'Monash Biomedicine Discovery Institute'
WHERE id = '870340b9-0c77-4e5e-b8b7-fe59bb645366';

UPDATE organizations_department
SET
    name = 'Лаборатория генетики животных',
    description = 'Демонстрационное подразделение для исследований созревания ооцитов и влияния ионов металлов.'
WHERE id = 'd1efb38d-e8b4-4772-bbf8-cb1c591f0524';

UPDATE studies_study
SET
    title = 'Влияние ионов титана и цинка на созревание ооцитов',
    description = 'Оценка влияния Ti/Zn на жизнеспособность и мейотическое созревание ооцитов.',
    status = 'draft'
WHERE id = '075e3efd-3f96-4e2e-9a05-fc4968362696';

UPDATE studies_experiment
SET
    title = 'Экспозиция ооцитов к Ti/Zn',
    description = 'Сравнение контрольных групп и концентраций Ti/Zn по показателям созревания ооцитов.',
    started_at = '2026-02-03',
    finished_at = '2026-03-28',
    status = 'active'
WHERE id = '48d63156-9108-4567-bb73-90339b8f7e29';
