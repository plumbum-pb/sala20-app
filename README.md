# Sala20 – rezerwacja sal (Prosty Biznes)

Prosta aplikacja webowa (HTML5, CSS3, JavaScript, bez serwera) do rezerwacji sal szkoleniowo-spotkaniowych.
Powstała w ramach laboratorium nr 2 z Inżynierii Programowania; kod wygenerowano z pomocą AI na podstawie kart z tablicy Kanban (Trello).

## Zakres (karty z Trello)
- **FR1** – przeglądanie dostępności sal w kalendarzu (wybór dnia, sale wolne / zajęte / minione, komunikat o braku wolnych terminów),
- **FR2** – rezerwacja sali (wybór sali, daty i godzin, kontrola kolizji terminów; pracownik – rezerwacja potwierdzona automatycznie, klient zewnętrzny – status „oczekuje na akceptację”),
- **FR3** – przeglądanie i anulowanie własnych rezerwacji,
- **FR4** – rejestracja konta klienta zewnętrznego (imię i nazwisko, e-mail; walidacja formatu i unikalności adresu).

## Uruchomienie
Otwórz plik `index.html` w przeglądarce. Dane zapisują się w `localStorage`. Użytkownik jest symulowany (lista w prawym górnym rogu).

## Publikacja (GitHub Pages)
Settings → Pages → Source: `Deploy from a branch` → `main` / `(root)`.

## Ograniczenia tej wersji
Brak serwera, haseł i prawdziwego logowania (konto = wpis w localStorage); akceptacja rezerwacji zewnętrznych (FR5), zarządzanie salami (FR6) i rolami (FR7) – w kolejnych iteracjach.
