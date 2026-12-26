"""Railways for which no current timetable file was found, with stations they serve.

A town here has a railway, so the map must not call it "no station nearby".
Names are as in Trainline's list, which gives their places.
"""

LINES: dict[tuple[str, str], tuple[str, ...]] = {
    ("Bari to Taranto and Salento (FSE)", "Da Bari a Taranto e al Salento (FSE)"): (
        "Triggiano", "Capurso", "Noicattaro", "Rutigliano", "Conversano", "Castellana Grotte", "Putignano",
        "Valenzano", "Adelfia", "Casamassima", "Sammichele", "Turi", "Noci", "Alberobello", "Locorotondo",
        "Martina Franca", "Crispiano", "Statte", "Cisternino Città", "Ceglie Messapico", "Manduria", "Sava",
        "Erchie-Torre Santa Susanna", "San Pancrazio Salentino", "Guagnano", "Salice-Veglie", "Novoli",
        "Carmiano-Magliano", "Campi Salentino", "San Cesario di Lecce", "San Donato di Lecce", "Sternatia",
        "Zollino", "Corigliano d'Otranto", "Melpignano", "Maglie", "Bagnolo del Salento", "Cannole",
        "Giurdignano", "Otranto", "Soleto", "Galatina", "Galatone Città", "Nardò Città",
        "Secli-Neviano-Aradeo", "Sannicola", "Alezio", "Gallipoli", "Copertino", "Parabita", "Matino",
        "Casarano", "Melissano", "Racale-Alliste", "Taviano", "Ugento-Taurisano", "Presicce-Acquarica",
        "Salve-Ruggiano", "Morciano-Barbarano-Giuliano", "Gagliano Leuca", "Muro Leccese", "Poggiardo",
        "Spongano", "Andrano Castiglione", "Tricase", "Tiggiano", "Alessano-Corsano",
        "Miggiano-Montesano-Specchia", "Tuglie",
    ),
    ("Around Etna (Circumetnea)", "Intorno all'Etna (Circumetnea)"): (
        "Misterbianco", "Paternò - Corso del Popolo", "Santa Maria di Licodia", "Biancavilla", "Adrano",
        "Bronte", "Maletto", "Randazzo", "Linguaglossa", "Piedimonte Etneo", "Riposto",
        "Castiglione di Sicilia", "Mascali", "Belpasso-Camporotondo",
    ),
    ("Trento to Malè and Mezzana", "Trento, Malè e Mezzana"): (
        "Mezzolombardo", "Denno", "Cles", "Malè", "Mezzana", "Dimaro", "Taio", "Tassullo", "Croviana",
        "Caldes", "Terzolas", "Cavizzana",
    ),
    ("Merano to Malles", "Merano e Malles"): (
        "Marlengo/Marling", "Naturno/Naturns", "Plaus", "Castelbello/Kastelbell", "Laces/Latsch",
        "Silandro/Schlanders", "Lasa/Laas", "Spondigna-Prato/Spondinig-Prad",
        "Sluderno-Glorenza Schluderns-Glurns", "Malles / Mals",
    ),
    ("Udine to Cividale", "Udine e Cividale"): ("Remanzacco", "Moimacco", "Cividale"),
    ("Rome to Civita Castellana and Viterbo", "Roma, Civita Castellana e Viterbo"): (
        "Sacrofano", "Riano", "Morlupo", "Rignano", "Sant'Oreste", "Civita Castellana", "Fabrica di Roma",
        "Corchiano", "Vignanello", "Vallerano", "Soriano", "Vitorchiano",
    ),
    ("Rome to Ostia", "Roma e Ostia"): ("Lido Centro",),
    ("Arezzo to Stia and Sinalunga", "Arezzo, Stia e Sinalunga"): (
        "Bibbiena", "Poppi", "Pratovecchio-Stia", "Rassina", "Subbiano", "Capolona", "Foiano della Chiana",
        "Lucignano-Marciano-Pozzo", "Monte San Savino", "Civitella-Badia Al Pino",
    ),
    ("Perugia to Sansepolcro and Todi", "Perugia, Sansepolcro e Todi"): (
        "Umbertide", "Città di Castello", "Sansepolcro", "Sangiustino", "Marsciano", "Todi Ponte Rio",
        "Fratta Todina-Montecastello Vibio", "Massa Martana", "Acquasparta", "Montecastrilli", "Sangemini",
    ),
    ("Mestre to Piove di Sacco and Adria", "Mestre, Piove di Sacco e Adria"): (
        "Mira Buse", "Campagnalupia-Camponogara", "Campolongo Maggiore", "Piove di Sacco", "Arzergrande",
        "Pontelongo", "Correzzola", "Cavarzere",
    ),
    ("Savigliano to Saluzzo and Cuneo (Arenaways)", "Savigliano, Saluzzo e Cuneo (Arenaways)"): (
        "Saluzzo", "Manta", "Verzuolo", "Costigliole Saluzzo", "Busca",
    ),
    ("Cagnano Varano to Peschici", "Cagnano Varano e Peschici"): (
        "Carpino", "Ischitella", "Rodi Garganico", "Vico del Gargano-San Menaio", "Peschici-Calenella",
    ),
    ("Calabria's narrow-gauge lines", "Linee a scartamento ridotto in Calabria"): (
        "Amato", "Cicala", "Decollatura", "Colosimi", "Bianchi", "Carpanzano", "Figline-Cellara", "Pedace",
        "Casole-Trenta",
    ),
    ("Domodossola to Re and Switzerland", "Domodossola, Re e Svizzera"): ("Re",),
    ("Genoa to Casella", "Genova e Casella"): (),
}  # fmt: skip
