"""The fire style of the game: the 7 tones of the molotov fire-patch reference (a glossy, vibrant fire: deep red edges, orange body, yellow, white-hot core).
Every fire sprite (bomb blast, pillar, molotov burst and patch) is quantised to exactly these colours, so all fire looks like one family.
The tones were measured from tools/items/reference/molotov_patch.gif (k-means of its lit pixels) plus a darker ember tone for the edges."""
FIRE = [(120, 10, 6), (157, 17, 5), (210, 81, 15), (249, 163, 13), (253, 226, 43), (253, 245, 150), (254, 252, 240)]

def tone_mean(heat):
    """heat = mean brightness 0..1 of a cell of a real-colour fire picture -> tone index"""
    return sum(heat >= t for t in (0.22, 0.34, 0.48, 0.64, 0.80, 0.93))

def tone_green(heat):
    """for the flat red / yellow GIFs: the amount of green tells red (low) from yellow (high)"""
    return sum(heat >= t for t in (0.10, 0.18, 0.30, 0.52, 0.75, 0.88))
