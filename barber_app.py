import customtkinter as ctk
from tkinter import messagebox
import json
import os
import urllib.request
import urllib.error
from datetime import datetime

DB_FILE = "bookings.json"

# EmailJS credentials
EMAILJS_PUBLIC_KEY = "m8Yjjj1bBbIXC_yv5"
EMAILJS_SERVICE_ID = "service_9bjl6w8"
EMAILJS_TEMPLATE_ID = "template_qhz06m8"

# Theme Configuration
ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue") # fallback base

class ModernBarberApp(ctk.CTk):
    def __init__(self):
        super().__init__()

        # Window Setup
        self.title("Kamm & Schere - Salon Dashboard")
        self.geometry("1000x650")
        self.minsize(950, 600)

        # Core colors
        self.color_bg = "#121212"
        self.color_card = "#1a1a1a"
        self.color_gold = "#d4af37"
        self.color_gold_hover = "#b5976f"
        self.color_green = "#2ecc71"
        self.color_orange = "#f39c12"

        self.bookings = []
        self.selected_booking = None
        self.active_tab = "pending" # "pending" or "confirmed"
        self.card_widgets = [] # Keep track of card frames to manage active states

        # Root Grid Layout (2 columns: Sidebar & Main Content)
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        # -------------------------------------------------------------
        # SIDEBAR PANEL (Left)
        # -------------------------------------------------------------
        self.sidebar_frame = ctk.CTkFrame(self, width=220, corner_radius=0, fg_color="#181818")
        self.sidebar_frame.grid(row=0, column=0, sticky="nsew")
        self.sidebar_frame.grid_rowconfigure(5, weight=1)

        # Brand / Logo Header
        self.brand_label = ctk.CTkLabel(self.sidebar_frame, text="Kamm & Schere", font=ctk.CTkFont(family="Cinzel", size=20, weight="bold"), text_color=self.color_gold)
        self.brand_label.grid(row=0, column=0, padx=20, pady=(30, 2))

        self.sub_brand_label = ctk.CTkLabel(self.sidebar_frame, text="SALON MANAGER", font=ctk.CTkFont(family="Montserrat", size=9, weight="bold"), text_color="#777777")
        self.sub_brand_label.grid(row=1, column=0, padx=20, pady=(0, 30))

        # Tab Button 1: Pending
        self.btn_tab_pending = ctk.CTkButton(
            self.sidebar_frame, 
            text="Ausstehende Anfragen", 
            fg_color=self.color_gold, 
            text_color="#121212", 
            font=ctk.CTkFont(family="Montserrat", size=12, weight="bold"),
            corner_radius=0, 
            height=40,
            command=self.show_pending_tab
        )
        self.btn_tab_pending.grid(row=2, column=0, padx=15, pady=8, sticky="ew")

        # Tab Button 2: Confirmed
        self.btn_tab_confirmed = ctk.CTkButton(
            self.sidebar_frame, 
            text="Bestätigte Termine", 
            fg_color="transparent", 
            text_color=self.color_white_or_gray("#ffffff"), 
            font=ctk.CTkFont(family="Montserrat", size=12),
            hover_color="#2c2c2c",
            corner_radius=0, 
            height=40,
            command=self.show_confirmed_tab
        )
        self.btn_tab_confirmed.grid(row=3, column=0, padx=15, pady=8, sticky="ew")

        # Refresh Button
        self.btn_refresh = ctk.CTkButton(
            self.sidebar_frame, 
            text="🔄 Aktualisieren", 
            fg_color="#2c2c2c", 
            text_color="#ffffff", 
            font=ctk.CTkFont(family="Montserrat", size=11),
            hover_color="#3a3a3a",
            corner_radius=4,
            command=self.load_data
        )
        self.btn_refresh.grid(row=4, column=0, padx=20, pady=(40, 10), sticky="ew")

        # Status label at bottom
        self.lbl_status = ctk.CTkLabel(self.sidebar_frame, text="Daten aktuell", font=ctk.CTkFont(family="Montserrat", size=10), text_color="#666666")
        self.lbl_status.grid(row=6, column=0, padx=20, pady=20, sticky="s")

        # -------------------------------------------------------------
        # MAIN LAYOUT FRAME (Right)
        # -------------------------------------------------------------
        self.main_container = ctk.CTkFrame(self, fg_color=self.color_bg, corner_radius=0)
        self.main_container.grid(row=0, column=1, sticky="nsew", padx=20, pady=20)
        self.main_container.grid_columnconfigure(0, weight=1)  # List Column
        self.main_container.grid_columnconfigure(1, weight=1)  # Detail Column
        self.main_container.grid_rowconfigure(0, weight=1)

        # List Column (Scrollable Cards view)
        self.list_pane = ctk.CTkFrame(self.main_container, fg_color="transparent")
        self.list_pane.grid(row=0, column=0, sticky="nsew", padx=(0, 10))
        
        self.list_header = ctk.CTkLabel(self.list_pane, text="Terminanfragen", font=ctk.CTkFont(family="Cinzel", size=18, weight="bold"), text_color="#ffffff")
        self.list_header.pack(anchor="w", pady=(0, 15))

        self.scroll_frame = ctk.CTkScrollableFrame(self.list_pane, fg_color="#181818", corner_radius=6, border_width=1, border_color="#2a2a2a")
        self.scroll_frame.pack(fill="both", expand=True)

        # Detail Column (Static details card view)
        self.details_pane = ctk.CTkFrame(self.main_container, fg_color=self.color_card, corner_radius=8, border_width=1, border_color="#3a321a")
        self.details_pane.grid(row=0, column=1, sticky="nsew", padx=(10, 0))
        self.details_pane.grid_columnconfigure(0, weight=1)
        self.details_pane.grid_rowconfigure(1, weight=1)

        self.setup_details_view()

        # Load Bookings initially
        self.load_data()

    def color_white_or_gray(self, default_color):
        return default_color

    # Tab Trigger Events
    def show_pending_tab(self):
        self.active_tab = "pending"
        self.btn_tab_pending.configure(fg_color=self.color_gold, text_color="#121212", font=ctk.CTkFont(family="Montserrat", size=12, weight="bold"))
        self.btn_tab_confirmed.configure(fg_color="transparent", text_color="#ffffff", font=ctk.CTkFont(family="Montserrat", size=12))
        self.list_header.configure(text="Ausstehende Anfragen")
        self.populate_cards()

    def show_confirmed_tab(self):
        self.active_tab = "confirmed"
        self.btn_tab_confirmed.configure(fg_color=self.color_gold, text_color="#121212", font=ctk.CTkFont(family="Montserrat", size=12, weight="bold"))
        self.btn_tab_pending.configure(fg_color="transparent", text_color="#ffffff", font=ctk.CTkFont(family="Montserrat", size=12))
        self.list_header.configure(text="Bestätigte Termine")
        self.populate_cards()

    def setup_details_view(self):
        # Header title
        title_lbl = ctk.CTkLabel(self.details_pane, text="Termindetails", font=ctk.CTkFont(family="Cinzel", size=16, weight="bold"), text_color=self.color_gold)
        title_lbl.grid(row=0, column=0, padx=25, pady=(25, 15), sticky="w")

        # Scrollable area for details in case notes are long
        self.details_scroll = ctk.CTkScrollableFrame(self.details_pane, fg_color="transparent")
        self.details_scroll.grid(row=1, column=0, sticky="nsew", padx=15, pady=0)
        self.details_scroll.columnconfigure(0, weight=1)

        # Fields labels
        self.detail_fields = {}
        fields = [
            ("Kunde:", "name"),
            ("E-Mail:", "email"),
            ("Telefon:", "phone"),
            ("Leistung:", "service"),
            ("Datum:", "date"),
            ("Uhrzeit:", "time"),
            ("Nachricht:", "message"),
            ("Status:", "status")
        ]

        for i, (label_text, key) in enumerate(fields):
            row_frm = ctk.CTkFrame(self.details_scroll, fg_color="transparent")
            row_frm.grid(row=i, column=0, pady=8, sticky="ew")
            
            lbl_title = ctk.CTkLabel(row_frm, text=label_text, font=ctk.CTkFont(family="Montserrat", size=11, weight="bold"), text_color="#777777", width=90, anchor="w")
            lbl_title.pack(side="left")
            
            lbl_val = ctk.CTkLabel(row_frm, text="-", font=ctk.CTkFont(family="Montserrat", size=12), text_color="#ffffff", wraplength=260, justify="left", anchor="w")
            lbl_val.pack(side="left", fill="x", expand=True)
            self.detail_fields[key] = lbl_val

        # Bottom Buttons Pane
        self.actions_frm = ctk.CTkFrame(self.details_pane, fg_color="transparent")
        self.actions_frm.grid(row=2, column=0, padx=25, pady=25, sticky="ew")
        self.actions_frm.columnconfigure(0, weight=1)

        self.btn_accept = ctk.CTkButton(
            self.actions_frm, 
            text="Termin Akzeptieren", 
            fg_color=self.color_gold, 
            text_color="#121212", 
            font=ctk.CTkFont(family="Montserrat", size=13, weight="bold"),
            hover_color=self.color_gold_hover,
            height=45,
            corner_radius=6,
            command=self.accept_booking
        )
        self.btn_accept.grid(row=0, column=0, sticky="ew")
        self.btn_accept.configure(state="disabled", fg_color="#333333", text_color="#777777") # initially disabled

    def load_data(self):
        self.clear_details()
        self.selected_booking = None
        self.lbl_status.configure(text="Lade Daten...")
        self.update_idletasks()

        if not os.path.exists(DB_FILE):
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump([], f)

        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                self.bookings = json.load(f)
        except Exception as e:
            messagebox.showerror("Fehler", f"Fehler beim Lesen der Termine:\n{e}")
            self.lbl_status.configure(text="Fehler beim Laden")
            return

        self.populate_cards()
        self.lbl_status.configure(text=f"Aktualisiert: {datetime.now().strftime('%H:%M:%S')}")

    def populate_cards(self):
        # Clear previous card items
        for widget in self.scroll_frame.winfo_children():
            widget.destroy()
        
        self.card_widgets.clear()
        
        # Filter bookings based on selected tab
        filtered = [b for b in self.bookings if b.get("status", "pending") == self.active_tab]
        
        # Sort by created date newest first
        filtered.sort(key=lambda x: x.get("created_at", ""), reverse=True)

        if not filtered:
            empty_lbl = ctk.CTkLabel(
                self.scroll_frame, 
                text="Keine Einträge vorhanden.", 
                font=ctk.CTkFont(family="Montserrat", size=11, slant="italic"), 
                text_color="#555555"
            )
            empty_lbl.pack(pady=40)
            return

        for booking in filtered:
            self.create_booking_card(booking)

    def create_booking_card(self, booking):
        card = ctk.CTkFrame(self.scroll_frame, fg_color="#222222", corner_radius=6, border_width=1, border_color="#2a2a2a", cursor="hand2")
        card.pack(fill="x", padx=4, pady=6)
        
        # Format Date YYYY-MM-DD -> DD.MM.YYYY
        date_str = booking.get("appointment_date", "")
        if "-" in date_str:
            parts = date_str.split("-")
            date_str = f"{parts[2]}.{parts[1]}.{parts[0]}"

        # Title/Service Line
        lbl_srv = ctk.CTkLabel(
            card, 
            text=booking.get("service_category", "Haarschnitt"), 
            font=ctk.CTkFont(family="Montserrat", size=12, weight="bold"), 
            text_color=self.color_gold
        )
        lbl_srv.pack(anchor="w", padx=15, pady=(12, 2))

        # Customer & Date Line
        lbl_cust = ctk.CTkLabel(
            card, 
            text=f"Kunde: {booking.get('user_name', '')}", 
            font=ctk.CTkFont(family="Montserrat", size=11), 
            text_color="#ffffff"
        )
        lbl_cust.pack(anchor="w", padx=15, pady=2)

        lbl_date = ctk.CTkLabel(
            card, 
            text=f"Termin: {date_str} um {booking.get('appointment_time', '')}", 
            font=ctk.CTkFont(family="Montserrat", size=10), 
            text_color="#888888"
        )
        lbl_date.pack(anchor="w", padx=15, pady=(2, 12))

        # Store booking on card for click event reference
        card.booking_data = booking
        
        # Event Bindings for Hover & Click (recursively apply to child labels as well)
        card.bind("<Button-1>", lambda e, b=booking, c=card: self.on_card_click(b, c))
        lbl_srv.bind("<Button-1>", lambda e, b=booking, c=card: self.on_card_click(b, c))
        lbl_cust.bind("<Button-1>", lambda e, b=booking, c=card: self.on_card_click(b, c))
        lbl_date.bind("<Button-1>", lambda e, b=booking, c=card: self.on_card_click(b, c))

        self.card_widgets.append(card)

    def on_card_click(self, booking, clicked_card):
        self.selected_booking = booking
        
        # Reset card styles, highlight clicked card
        for card in self.card_widgets:
            card.configure(fg_color="#222222", border_color="#2a2a2a")
        
        clicked_card.configure(fg_color="#282828", border_color=self.color_gold)

        # Update details pane
        self.display_details(booking)

    def display_details(self, booking):
        date_str = booking.get("appointment_date", "")
        if "-" in date_str:
            parts = date_str.split("-")
            date_str = f"{parts[2]}.{parts[1]}.{parts[0]}"

        self.detail_fields["name"].configure(text=booking.get("user_name", "-"))
        self.detail_fields["email"].configure(text=booking.get("user_email", "-"))
        self.detail_fields["phone"].configure(text=booking.get("user_phone", "-"))
        self.detail_fields["service"].configure(text=booking.get("service_category", "-"))
        self.detail_fields["date"].configure(text=date_str)
        self.detail_fields["time"].configure(text=booking.get("appointment_time", "-"))
        self.detail_fields["message"].configure(text=booking.get("user_message", "-") or "-")
        
        status = booking.get("status", "pending")
        if status == "confirmed":
            self.detail_fields["status"].configure(text="BESTÄTIGT", text_color=self.color_green)
            self.btn_accept.configure(state="disabled", fg_color="#333333", text_color="#777777")
        else:
            self.detail_fields["status"].configure(text="AUSSTEHEND", text_color=self.color_orange)
            self.btn_accept.configure(state="normal", fg_color=self.color_gold, text_color="#121212")

    def clear_details(self):
        for lbl in self.detail_fields.values():
            lbl.configure(text="-", text_color="#ffffff")
        self.btn_accept.configure(state="disabled", fg_color="#333333", text_color="#777777")

    def accept_booking(self):
        if not self.selected_booking:
            return
            
        booking = self.selected_booking
        
        # Set status
        booking["status"] = "confirmed"

        # Save to database file
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(self.bookings, f, indent=4, ensure_ascii=False)
        except Exception as e:
            messagebox.showerror("Fehler", f"Datenbank-Speicherungsfehler:\n{e}")
            return

        self.btn_accept.configure(text="Sende E-Mail...", state="disabled")
        self.update_idletasks()

        # Trigger customer email confirmation via EmailJS
        success = self.send_customer_email(booking)
        
        self.btn_accept.configure(text="Termin Akzeptieren")
        
        if success:
            messagebox.showinfo("Bestätigt", f"Der Termin für {booking.get('user_name')} wurde akzeptiert und eine E-Mail-Bestätigung gesendet!")
        else:
            messagebox.showwarning("E-Mail fehlgeschlagen", f"Termin wurde lokal als Bestätigt markiert, aber das Senden der E-Mail über EmailJS ist fehlgeschlagen.")

        # Reload views
        self.load_data()

    def send_customer_email(self, booking):
        """
        Submits request to EmailJS REST API.
        """
        url = "https://api.emailjs.com/api/v1.0/email/send"
        
        date_str = booking.get("appointment_date", "")
        if "-" in date_str:
            parts = date_str.split("-")
            date_str = f"{parts[2]}.{parts[1]}.{parts[0]}"

        payload = {
            "service_id": EMAILJS_SERVICE_ID,
            "template_id": EMAILJS_TEMPLATE_ID,
            "user_id": EMAILJS_PUBLIC_KEY,
            "template_params": {
                "user_name": booking.get("user_name", ""),
                "user_email": booking.get("user_email", ""),
                "user_phone": booking.get("user_phone", ""),
                "service_category": booking.get("service_category", ""),
                "appointment_date": date_str,
                "appointment_time": booking.get("appointment_time", ""),
                "user_message": "Ihr Termin wurde erfolgreich akzeptiert und für Sie reserviert! Wir freuen uns auf Ihren Besuch."
            }
        }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                url, 
                data=req_data,
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=10) as response:
                res_content = response.read().decode("utf-8")
                return response.status == 200 or res_content == "OK"
        except urllib.error.HTTPError as e:
            print(f"EmailJS Error: {e.code} - {e.reason}")
            return False
        except Exception as e:
            print("Connection error:", e)
            return False

if __name__ == "__main__":
    app = ModernBarberApp()
    app.mainloop()
