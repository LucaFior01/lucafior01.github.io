"""The nine products, as codes of the Harmonized System. They are the same in every edition that has them."""

PRODUCTS: dict[str, tuple[str, ...]] = {
    "chips": ("854231", "854232", "854233", "854239", "854290"),
    "machines": ("848620",),
    "batteries": ("850760",),
    "magnets": ("850511",),
    "rare-earths": ("280530", "284610", "284690"),
    "lithium": ("282520", "283691"),
    "cobalt": ("282200", "810520"),
    "graphite": ("250410", "380110"),  # natural in powder or flakes, and artificial
    "magnesium": ("810411", "810419"),
}
