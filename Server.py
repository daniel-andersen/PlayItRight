from flask import Flask

app = Flask(__name__, static_url_path='', static_folder='')


@app.after_request
def revalidate_static_files(response):
    """Allow caching, but check for updates on every request."""
    response.headers['Cache-Control'] = 'public, max-age=0, must-revalidate'
    return response


if __name__ == '__main__':
    app.run()
