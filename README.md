# TechVolunteer Platform  
**Narzędzie do planowania wolontariatu technologicznego**

---

##  Opis projektu

**TechVolunteer Platform** to aplikacja webowa stworzona w celu wspierania organizacji społecznych
w planowaniu i zarządzaniu wolontariatem technologicznym (IT).
Platforma umożliwia publikowanie projektów wolontariackich, zgłaszanie się wolontariuszy,
zarządzanie zadaniami, rejestrowanie przepracowanych godzin oraz komunikację pomiędzy uczestnikami.

---

##  Cel projektu

- Wsparcie organizacji w planowaniu projektów wolontariackich IT
- Ułatwienie komunikacji pomiędzy organizacjami, wolontariuszami i koordynatorami
- Monitorowanie postępów prac (zadania, statusy, godziny)
- Rozwijanie kompetencji projektowych i programistycznych

---

## Role użytkowników

- **Wolontariusz**
  - przegląda projekty
  - zgłasza się do projektów
  - realizuje zadania
  - rejestruje przepracowane godziny
  - otrzymuje powiadomienia

- **Organizacja**
  - tworzy projekty
  - zarządza zgłoszeniami wolontariuszy
  - tworzy i przypisuje zadania
  - monitoruje godziny pracy

- **Koordynator**
  - nadzoruje projekty
  - zarządza zadaniami i zgłoszeniami
  - wspiera organizacje

---

## Funkcjonalności

### Projekty
- tworzenie projektów wolontariackich
- filtrowanie i wyszukiwanie projektów
- statusy projektów (otwarty, w trakcie, zakończony)

### Zgłoszenia
- zgłaszanie się wolontariuszy do projektów
- akceptowanie i odrzucanie zgłoszeń

### Zadania
- tworzenie zadań w ramach projektu
- przypisywanie zadań do wolontariuszy
- śledzenie statusów zadań

### WorkLog (godziny pracy)
- rejestrowanie przepracowanych godzin
- podsumowanie godzin na projekt i wolontariusza
- analiza zaangażowania

### Powiadomienia i e-maile (symulacja)
- powiadomienia o:
  - zgłoszeniach
  - zmianach statusów
  - przypisaniu zadań
  - dodaniu godzin
- symulacja wysyłki e-maili (EmailLog)

### Panel użytkownika
- podgląd własnych projektów / zgłoszeń / zadań
- lista powiadomień
- podsumowanie aktywności

### Dashboard analityczny
- statystyki systemowe
- liczba użytkowników, projektów, zadań
- ranking projektów i wolontariuszy według godzin

---

## Technologie

### Backend
- Python 3
- Flask
- Flask SQLAlchemy
- SQLite
- REST API
- Flask-CORS

### Frontend
- HTML5
- CSS3 (Bootstrap 5)
- JavaScript (Vanilla JS)
- Live Server (do uruchamiania frontendu)

---

## Struktura projektu

TechVolunteer_Platform/
│
├── backend/
│ ├── app.py
│ ├── extensions.py
│ ├── models/
│ ├── routes/
│ ├── services/
│ └── database.db
│
├── frontend/
│ ├── index.html
│ ├── login.html
│ ├── panel.html
│ ├── dashboard.html
│ ├── create_project.html
│ ├── project_detail.html
│ ├── css/
│ └── js/
│
└── README.md

---

## Uruchomienie projektu

### Backend
```bash
cd TechVolunteer_Platform
python -m backend.app

Backend uruchomi się pod adresem:
http://127.0.0.1:3000

Frontend
Otwórz folder frontend w Visual Studio Code
Uruchom plik login.html przez Live Server


Dane testowe (demo)
Wolontariusz: adam.vol@demo.pl
Organizacja: fundacja@demo.pl
Koordynator: koord@demo.pl


