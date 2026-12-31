"""Eigen pixeliconen voor namen zonder Pixelarticon: een basis plus een toevoeging, op hetzelfde raster van 2 eenheden."""
CUT = "M0 0h24v11h-11v13h-13z"  # laat rechtsonder ruimte voor een badge
SLASH = "M3 1h2v2H3zM5 3h2v2H5zM7 5h2v2H7zM9 7h2v2H9zM11 9h2v2h-2zM13 11h2v2h-2zM15 13h2v2h-2zM17 15h2v2h-2zM19 17h2v2h-2zM21 19h2v2h-2z"
BADGE = {
    "x": "M14 14h2v2h-2zM20 14h2v2h-2zM16 16h2v2h-2zM18 16h2v2h-2zM16 18h2v2h-2zM18 18h2v2h-2zM14 20h2v2h-2zM20 20h2v2h-2z",
    "plus": "M17 13h2v4h4v2h-4v4h-2v-4h-4v-2h4z",
    "check": "M20 14h2v2h-2zM18 16h2v2h-2zM14 16h2v2h-2zM16 18h2v2h-2z",
    "lock": "M16 13h4v2h-4zM14 15h2v2h-2zM20 15h2v2h-2zM13 17h10v6H13z",
    "alert": "M17 13h2v6h-2zM17 21h2v2h-2z",
    "search": "M15 13h4v2h-4zM13 15h2v4h-2zM19 15h2v4h-2zM15 19h4v2h-4zM21 21h2v2h-2z",
}
UPLEFT = "M6 6h10v2h-6v2H8v6H6zM10 10h2v2h-2zM12 12h2v2h-2zM14 14h2v2h-2zM16 16h2v2h-2z"
# naam: (basis uit Pixelarticons of None, toevoeging, basis inkorten)
EXTRA = {
    "Activity": (None, "M2 11h4v2H2zM6 7h2v4H6zM8 3h2v4H8zM10 7h2v8h-2zM12 15h2v6h-2zM14 13h2v2h-2zM16 11h6v2h-6z", 0),
    "ArrowUpLeft": (None, UPLEFT, 0),
    "MoveUpRight": (None, "M8 6h10v10h-2v-6h-2V8H8zM12 10h2v2h-2zM10 12h2v2h-2zM8 14h2v2H8zM6 16h2v2H6z", 0),
    "SquareArrowDownLeft": (None, "M4 2h16v2H4zM2 4h2v16H2zM20 4h2v16h-2zM4 20h16v2H4zM8 10h2v4h4v2H8zM12 10h2v2h-2zM14 8h2v2h-2zM10 12h2v2h-2z", 0),
    "SquareDashed": (None, "M4 2h4v2H4zM10 2h4v2h-4zM16 2h4v2h-4zM2 4h2v4H2zM20 4h2v4h-2zM2 10h2v4H2zM20 10h2v4h-2zM2 16h2v4H2zM20 16h2v4h-2zM4 20h4v2H4zM10 20h4v2h-4zM16 20h4v2h-4z", 0),
    "Pilcrow": (None, "M8 3h12v2h-2v16h-2V5h-3v16h-2v-8H8zM6 5h2v6H6z", 0),
    "Text": (None, "M3 5h18v2H3zM3 11h18v2H3zM3 17h12v2H3z", 0),
    "WrapText": (None, "M3 4h18v2H3zM3 11h16v2H3zM19 13h2v4h-2zM13 17h6v2h-6zM11 15h2v2h-2zM11 19h2v2h-2zM3 17h5v2H3z", 0),
    "Ticket": (None, "M2 5h20v2H2zM2 17h20v2H2zM2 7h2v2H2zM20 7h2v2h-2zM4 9h2v6H4zM18 9h2v6h-2zM2 15h2v2H2zM20 15h2v2h-2zM12 8h2v2h-2zM12 11h2v2h-2zM12 14h2v2h-2z", 0),
    "OctagonX": (None, "M8 2h8v2H8zM6 4h2v2H6zM16 4h2v2h-2zM4 6h2v2H4zM18 6h2v2h-2zM2 8h2v8H2zM20 8h2v8h-2zM4 16h2v2H4zM18 16h2v2h-2zM6 18h2v2H6zM16 18h2v2h-2zM8 20h8v2H8zM8 8h2v2H8zM14 8h2v2h-2zM10 10h4v4h-4zM8 14h2v2H8zM14 14h2v2h-2z", 0),
    "FingerprintPattern": (None, "M8 2h8v2H8zM5 4h3v2H5zM16 4h3v2h-3zM3 6h2v6H3zM19 6h2v10h-2zM9 6h6v2H9zM7 8h2v8H7zM15 8h2v10h-2zM11 10h2v12h-2zM5 16h2v4H5zM15 18h-2v2h2z", 0),
    "PackageOpen": (None, "M10 9h4v2h-4zM2 5h8v2H2zM14 5h8v2h-8zM10 7h4v2h-4zM2 7h2v4H2zM20 7h2v4h-2zM4 11h6v2H4zM14 11h6v2h-6zM4 13h2v6H4zM18 13h2v6h-2zM11 13h2v8h-2zM6 19h5v2H6zM13 19h5v2h-5z", 0),
    "Cable": (None, "M4 2h2v4H4zM8 2h2v4H8zM3 6h8v4H3zM6 10h2v8H6zM8 18h6v2H8zM14 10h2v8h-2zM16 8h4v2h-4zM14 14h8v2h-8zM15 18h2v4h-2zM19 18h2v4h-2zM14 16h8v2h-8z", 0),
    "CalendarArrowDown": ("calendar-import", "", 0), "CalendarArrowUp": ("calendar-export", "", 0),
    "ChevronsLeftRightEllipsis": ("chevrons-horizontal", "", 0), "VolumeOff": ("volume-x", "", 0), "UserRoundX": ("user-x", "", 0),
    "ClockAlert": ("clock", BADGE["alert"], 1), "FolderSearch": ("folder", BADGE["search"], 1), "PackagePlus": ("package", BADGE["plus"], 1),
    "UserCheck": ("user", BADGE["check"], 1), "UserLock": ("user", BADGE["lock"], 1),
    "CloudOff": ("cloud", SLASH, 0), "FlaskConicalOff": ("potion", SLASH, 0), "Link2Off": ("link", SLASH, 0),
    "MessageSquareOff": ("message", SLASH, 0), "WifiOff": ("wifi", SLASH, 0),
}
