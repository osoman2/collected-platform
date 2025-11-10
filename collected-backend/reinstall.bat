@echo off

REM Uninstall old packages
echo Uninstalling old packages...
pip uninstall -y langchain langchain-openai langchain-groq langchain-core pydantic pydantic-settings

REM Install new packages
echo Installing updated packages...
pip install -r requirements.txt

echo Done! Try running the server again.
pause

