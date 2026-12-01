import time, os
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

BASE = "http://localhost:8081/"
def driver(w=390, h=844):
    o = Options(); o.add_argument("-headless"); o.binary_location = "/tmp/mamba/envs/ff/bin/firefox"
    d = webdriver.Firefox(options=o, service=Service("/tmp/mamba/envs/ff/bin/geckodriver"))
    d.set_window_size(w, h + 90)  # chrome offset
    d.set_script_timeout(30)
    return d
def shot(d, name): d.save_screenshot(f"/tmp/shots/{name}.png"); print("shot", name)
def sleep(s): time.sleep(s)
def by_label(d, label, timeout=10, exact=True):
    end = time.time() + timeout
    while time.time() < end:
        xp = f'//*[@aria-label="{label}"]' if exact else f'//*[contains(@aria-label,"{label}")]'
        els = [e for e in d.find_elements(By.XPATH, xp) if e.is_displayed()]
        if els: return els[0]
        time.sleep(0.2)
    raise AssertionError(f"no element with aria-label {label!r}")
def by_text(d, text, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        els = [e for e in d.find_elements(By.XPATH, f'//*[normalize-space(text())="{text}" or contains(normalize-space(text()),"{text}")]') if e.is_displayed()]
        if els: return els[0]
        time.sleep(0.2)
    raise AssertionError(f"no element with text {text!r}")
def click(el, d): d.execute_script("arguments[0].click()", el)
def body_text(d): return d.find_element(By.TAG_NAME, "body").text
