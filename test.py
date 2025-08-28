from selenium import webdriver
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.common.by import By
import os

username = "bli_admin"
password = "bli1234!!"
PATH = os.path.join(os.getcwd(), "geckodriver.exe")

service = Service(PATH)
driver = webdriver.Firefox(service=service)
try : 
    driver.get("https://ppi-cantona.idfood.co.id/")
    username_field = driver.find_element(By.ID, "floatingInput")
    username_field.send_keys(username)
    print('Emtered Username')

    password_field = driver.find_element(By.ID, "floatingPassword") 
    password_field.send_keys(password)
    print("Entered password")

    login_button = driver.find_element(By.XPATH, "//button[contains(text(),'Login')]")
    login_button.click()
    print("Clicked Login Button")


finally:
    # Tutup browser
    print('done')
    # driver.quit()
